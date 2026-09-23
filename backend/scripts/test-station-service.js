require("dotenv").config();

const pool = require("../src/config/database");

const {
  getRoute,
  extractRouteFreeways,
} = require("../src/services/routing.service");

const {
  findStationsNearRoute,
} = require("../src/services/station.service");

const run = async () => {
  console.log("Generating route...");

  const route = await getRoute(
    37.7749,
    -122.4194,
    37.3382,
    -121.8863
  );

  const geometry = route.routes[0].geometry;
  const routeFreeways = extractRouteFreeways(route);

console.log(
  "Freeways actually used by route:",
  routeFreeways
);

  console.log("Finding direction-matching PeMS stations...");

  const result = await findStationsNearRoute(
  geometry,
  500,
  60,
  routeFreeways
);

  console.log("\nCandidate stations:");
  console.log(result.candidate_count);

console.log("\nDirection + freeway matching stations:");
  console.log(result.matching_count);

  console.table(
    result.stations.map((station) => ({
      station_id: station.station_id,
      freeway: station.freeway,
      direction: station.direction,
      route_bearing: station.route_bearing,
      diff: station.direction_difference,
      distance_m: station.distance_meters,
      route_fraction: station.route_fraction,
      name: station.station_name,
    }))
  );

  await pool.end();
};

run().catch(async (error) => {
  console.error("Test failed:", error);

  try {
    await pool.end();
  } catch {}

  process.exit(1);
});