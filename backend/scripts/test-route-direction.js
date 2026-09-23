const pool = require("../src/config/database");
const { getRoute } = require("../src/services/routing.service");

const run = async () => {
  const route = await getRoute(37.7749, -122.4194, 37.3382, -121.8863);
  const geometry = route.routes[0].geometry;

  const bufferMeters = 500;
  const windowFraction = 0.01;

  const result = await pool.query(
    `
    WITH route AS (
      SELECT ST_SetSRID(ST_GeomFromGeoJSON($1), 4326) AS geom
    ),
    nearby_stations AS (
      SELECT
        s.station_id,
        s.freeway,
        s.direction AS stored_direction,
        s.station_name,
        s.location,
        ST_Distance(s.location, route.geom::geography) AS distance_meters,
        ST_LineLocatePoint(route.geom, s.location::geometry) AS route_fraction
      FROM pems_stations s, route
      WHERE ST_DWithin(s.location, route.geom::geography, $2)
    )
    SELECT
      station_id,
      freeway,
      stored_direction,
      station_name,
      distance_meters,
      degrees(
        ST_Azimuth(
          ST_LineInterpolatePoint(route.geom, GREATEST(route_fraction - $3, 0))::geography,
          ST_LineInterpolatePoint(route.geom, LEAST(route_fraction + $3, 1))::geography
        )
      ) AS tangent_bearing,
      degrees(
        ST_Azimuth(
          ST_LineInterpolatePoint(route.geom, route_fraction)::geography,
          location::geography
        )
      ) AS bearing_to_station
    FROM nearby_stations, route
    ORDER BY distance_meters
    `,
    [JSON.stringify(geometry), bufferMeters, windowFraction]
  );

  const annotated = result.rows.map((row) => {
    const relative = ((row.bearing_to_station - row.tangent_bearing) + 360) % 360;
    const side = relative < 180 ? "right" : "left";

    return {
      station_id: row.station_id,
      freeway: row.freeway,
      stored_direction: row.stored_direction,
      side,
      distance_m: Number(row.distance_meters).toFixed(1),
      relative_deg: relative.toFixed(1),
      station_name: row.station_name,
    };
  });

  console.log(`Analyzed ${annotated.length} nearby stations by side-of-route:\n`);
  console.table(annotated);

  // Group by freeway + stored_direction to see if "side" is consistent within each group
  const groups = {};
  annotated.forEach((r) => {
    const key = `${r.freeway}-${r.stored_direction}`;
    if (!groups[key]) groups[key] = { right: 0, left: 0 };
    groups[key][r.side]++;
  });

  console.log("\nConsistency check (freeway-direction should be almost all 'right' OR almost all 'left', not mixed):");
  console.table(groups);

  await pool.end();
};

run().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});