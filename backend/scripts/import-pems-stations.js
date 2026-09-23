/**
 * Imports Caltrans District 4 mainline (ML) PeMS station metadata
 * into the pems_stations table.
 *
 * Usage:
 *   node scripts/import-pems-stations.js path/to/d04_text_meta_2024_10_19.txt
 *
 * Source file format: tab-separated, PeMS station metadata export.
 * Only rows where Type === "ML" (mainline) are imported.
 */

const fs = require("fs");
const path = require("path");
const pool = require("../src/config/database");

const BATCH_SIZE = 500;

const parseFile = (filePath) => {
  const raw = fs.readFileSync(filePath, "utf8");
  const lines = raw.split(/\r?\n/).filter((line) => line.trim().length > 0);

  const header = lines[0].split("\t");
  const col = (name) => header.indexOf(name);

  const idxId = col("ID");
  const idxFwy = col("Fwy");
  const idxDir = col("Dir");
  const idxLat = col("Latitude");
  const idxLon = col("Longitude");
  const idxType = col("Type");
  const idxName = col("Name");

  const stations = [];

  for (let i = 1; i < lines.length; i++) {
    const fields = lines[i].split("\t");

    if (fields[idxType] !== "ML") {
      continue;
    }

    const stationId = parseInt(fields[idxId], 10);
    const freeway = parseInt(fields[idxFwy], 10);
    const direction = fields[idxDir];
    const latitude = parseFloat(fields[idxLat]);
    const longitude = parseFloat(fields[idxLon]);
    const stationName = fields[idxName] || null;

    if (
      !Number.isFinite(stationId) ||
      !Number.isFinite(freeway) ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      !direction
    ) {
      console.warn(`Skipping malformed row ${i + 1}: ${lines[i]}`);
      continue;
    }

    stations.push({
      stationId,
      freeway,
      direction,
      stationName,
      latitude,
      longitude,
    });
  }

  return stations;
};

const insertBatch = async (client, batch) => {
  const values = [];
  const placeholders = [];

  batch.forEach((s, i) => {
    const base = i * 6;
    placeholders.push(
      `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, ST_SetSRID(ST_MakePoint($${base + 5}, $${base + 6}), 4326)::geography)`
    );
    values.push(
      s.stationId,
      s.freeway,
      s.direction,
      s.stationName,
      s.longitude,
      s.latitude
    );
  });

  const query = `
    INSERT INTO pems_stations (station_id, freeway, direction, station_name, location)
    VALUES ${placeholders.join(", ")}
    ON CONFLICT (station_id) DO NOTHING
  `;

  const result = await client.query(query, values);
  return result.rowCount;
};

const run = async () => {
  const filePath = process.argv[2];

  if (!filePath) {
    console.error("Usage: node scripts/import-pems-stations.js <path-to-metadata-file>");
    process.exit(1);
  }

  const resolvedPath = path.resolve(filePath);

  if (!fs.existsSync(resolvedPath)) {
    console.error(`File not found: ${resolvedPath}`);
    process.exit(1);
  }

  console.log(`Parsing ${resolvedPath} ...`);
  const stations = parseFile(resolvedPath);
  console.log(`Parsed ${stations.length} mainline (ML) stations.`);

  const client = await pool.connect();
  let totalInserted = 0;

  try {
    for (let i = 0; i < stations.length; i += BATCH_SIZE) {
      const batch = stations.slice(i, i + BATCH_SIZE);
      const inserted = await insertBatch(client, batch);
      totalInserted += inserted;
      console.log(
        `Batch ${Math.floor(i / BATCH_SIZE) + 1}: inserted ${inserted} of ${batch.length} rows`
      );
    }

    console.log(`\nDone. ${totalInserted} new rows inserted (existing station_ids skipped via ON CONFLICT).`);

    const countResult = await client.query("SELECT COUNT(*) FROM pems_stations");
    console.log(`pems_stations now contains ${countResult.rows[0].count} total rows.`);
  } finally {
    client.release();
    await pool.end();
  }
};

run().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});