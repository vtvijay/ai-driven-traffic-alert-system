const run = async () => {
  const osrmServiceUrl = process.env.OSRM_SERVICE_URL || "http://localhost:5001";

  const coordinates = "-122.4194,37.7749;-121.8863,37.3382";

  const response = await fetch(
   `${osrmServiceUrl}/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=true`
  );

  const data = await response.json();

  if (!response.ok || data.code !== "Ok") {
    console.error("OSRM request failed:", JSON.stringify(data));
    process.exit(1);
  }

  const steps = data.routes[0].legs[0].steps;

  console.log(`Route has ${steps.length} steps.\n`);

  const summary = steps.map((step, i) => ({
    index: i,
    name: step.name || "(unnamed)",
    ref: step.ref || "(no ref)",
    distance_m: step.distance.toFixed(1),
    bearing_before: step.maneuver.bearing_before,
    bearing_after: step.maneuver.bearing_after,
    maneuver_type: step.maneuver.type,
  }));

  console.table(summary);
};

require("dotenv").config();
run().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});