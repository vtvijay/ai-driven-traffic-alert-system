const pool = require("../src/config/database");
const { getRoute } = require("../src/services/routing.service");

const run = async () => {
  const route = await getRoute(37.7749, -122.4194, 37.3382, -121.8863);
  const geometry = route.routes[0].geometry;

  const bufferMeters = 500;

  const result = await pool.query(
    `
    SELECT
      station_id,
      freeway,
      direction,
      station_name,
      ST_Distance(
        location,
        ST_SetSRID(ST_GeomFromGeoJSON($1), 4326)::geography
      ) AS distance_meters
    FROM pems_stations
    WHERE ST_DWithin(
      location,
      ST_SetSRID(ST_GeomFromGeoJSON($1), 4326)::geography,
      $2
    )
    ORDER BY distance_meters
    `,
    [JSON.stringify(geometry), bufferMeters]
  );

  console.log(`Found ${result.rows.length} stations within ${bufferMeters}m of the route:`);
  console.table(result.rows);

  await pool.end();
};

run().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});