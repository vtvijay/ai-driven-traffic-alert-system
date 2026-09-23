require("dotenv").config();

const {
  getRoute,
  extractFreewaysFromRoute,
} = require("../src/services/routing.service");

const {
  findStationsNearRoute,
} = require("../src/services/station.service");

const {
  selectRepresentativeStations,
} = require("../src/services/stationSelection.service");

const {
  getRouteTrafficPrediction,
} = require("../src/services/ml.service");


const origin = {
  name: "San Francisco",
  lat: 37.7749,
  lon: -122.4194,
};

const destination = {
  name: "San Jose",
  lat: 37.3382,
  lon: -121.8863,
};

const predictionTime =
  "2025-03-17 08:00:00";


const run = async () => {
  try {
    console.log(
      `Testing ${origin.name} -> ${destination.name}`
    );

    const routeData =
      await getRoute(
        origin.lat,
        origin.lon,
        destination.lat,
        destination.lon,
        false
      );

    const route =
      routeData.routes?.[0];

    if (!route) {
      throw new Error(
        "No OSRM route returned"
      );
    }

    const freeways =
      extractFreewaysFromRoute(route);

    const stationResult =
      await findStationsNearRoute(
        route.geometry,
        500,
        60,
        freeways
      );

    const selectedStations =
      selectRepresentativeStations(
        stationResult.stations,
        10
      );

    const stationIds =
      selectedStations.map(
        (station) =>
          station.station_id
      );

    console.log(
      `Selected stations: ${stationIds.length}`
    );

    if (stationIds.length === 0) {
      throw new Error(
        "No usable PeMS stations"
      );
    }

    const prediction =
      await getRouteTrafficPrediction(
        stationIds,
        predictionTime
      );

    console.log(
      "\nRoute summary:"
    );

    console.dir(
      prediction
        .congestion_analysis
        .route_summary,
      {
        depth: null,
        colors: true,
      }
    );

    console.log(
  "\nWorst predicted congestion:"
);

console.log(
  prediction
    .congestion_analysis
    .worst_predicted_congestion
);

    console.log(
      "\nWorst station:"
    );

    console.log(
      prediction
        .congestion_analysis
        .worst_station
    );

  } catch (error) {
    console.error(
      "Test failed:",
      error.message
    );
  }
};


run();