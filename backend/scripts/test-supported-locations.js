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

const locations = {
  "San Francisco": {
    lat: 37.7749,
    lon: -122.4194,
  },

  Oakland: {
    lat: 37.8044,
    lon: -122.2712,
  },

  Berkeley: {
    lat: 37.8715,
    lon: -122.2730,
  },

  Fremont: {
    lat: 37.5485,
    lon: -121.9886,
  },

  "San Mateo": {
    lat: 37.5630,
    lon: -122.3255,
  },

  "Palo Alto": {
    lat: 37.4419,
    lon: -122.1430,
  },

  "San Jose": {
    lat: 37.3382,
    lon: -121.8863,
  },

  "San Rafael": {
    lat: 37.9735,
    lon: -122.5311,
  },

  Vallejo: {
    lat: 38.1041,
    lon: -122.2566,
  },

  Napa: {
    lat: 38.2975,
    lon: -122.2869,
  },

  "Santa Rosa": {
    lat: 38.4404,
    lon: -122.7141,
  },
};

const predictionTime =
  "2025-03-17 08:00:00";

const classifyRoute = (
  predictedCount,
  selectedCount
) => {
  if (predictedCount === 0) {
    return "UNSUPPORTED";
  }

  if (predictedCount <= 2) {
    return "LIMITED";
  }

  if (predictedCount <= 4) {
    return "SUPPORTED";
  }

  return "STRONG";
};

const testRoute = async (
  originName,
  destinationName
) => {
  const origin =
    locations[originName];

  const destination =
    locations[destinationName];

  try {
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
      return {
        origin: originName,
        destination: destinationName,
        status: "UNSUPPORTED",
        reason: "No OSRM route",
      };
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

    if (stationIds.length === 0) {
      return {
        origin: originName,
        destination: destinationName,
        status: "UNSUPPORTED",
        distance_km:
          Number(
            (
              route.distance /
              1000
            ).toFixed(1)
          ),
        freeways:
          freeways.join(", "),
        matched_stations:
          stationResult.matching_count,
        selected_stations: 0,
        predicted_stations: 0,
        coverage_percent: 0,
        reason:
          "No usable PeMS stations",
      };
    }

    const prediction =
      await getRouteTrafficPrediction(
        stationIds,
        predictionTime
      );

    const predictedCount =
      prediction
        ?.station_predictions
        ?.filter(
          (item) =>
            item.status === "predicted"
        )
        .length || 0;

    const coveragePercent =
      Number(
        (
          (
            predictedCount /
            stationIds.length
          ) *
          100
        ).toFixed(1)
      );

    const status =
      classifyRoute(
        predictedCount,
        stationIds.length
      );

    return {
      origin: originName,
      destination: destinationName,
      status,
      distance_km:
        Number(
          (
            route.distance /
            1000
          ).toFixed(1)
        ),
      freeways:
        freeways.join(", "),
      matched_stations:
        stationResult.matching_count,
      selected_stations:
        stationIds.length,
      predicted_stations:
        predictedCount,
      coverage_percent:
        coveragePercent,
      reason:
        predictedCount === 0
          ? "No historical ML predictions"
          : "",
    };
  } catch (error) {
    return {
      origin: originName,
      destination: destinationName,
      status: "UNSUPPORTED",
      reason:
        error.message,
    };
  }
};

const main = async () => {
  const names =
    Object.keys(locations);

  const results = [];

  console.log(
    "\n========================================"
  );

  console.log(
    "STRONG DIRECTIONAL LOCATION TEST"
  );

  console.log(
    "Prediction time:",
    predictionTime
  );

  console.log(
    "========================================\n"
  );

  for (const origin of names) {
    for (const destination of names) {
      if (
        origin === destination
      ) {
        continue;
      }

      process.stdout.write(
        `${origin} -> ${destination} ... `
      );

      const result =
        await testRoute(
          origin,
          destination
        );

      results.push(result);

      if (
        result.status === "STRONG"
      ) {
        console.log(
          `STRONG (${result.predicted_stations}/${result.selected_stations}, ${result.coverage_percent}%)`
        );
      } else if (
        result.status === "SUPPORTED"
      ) {
        console.log(
          `SUPPORTED (${result.predicted_stations}/${result.selected_stations}, ${result.coverage_percent}%)`
        );
      } else if (
        result.status === "LIMITED"
      ) {
        console.log(
          `LIMITED (${result.predicted_stations}/${result.selected_stations}, ${result.coverage_percent}%)`
        );
      } else {
        console.log(
          `UNSUPPORTED (${result.reason})`
        );
      }
    }
  }

  console.log(
    "\n========================================"
  );

  console.log(
    "FULL DIRECTIONAL RESULTS"
  );

  console.log(
    "========================================\n"
  );

  console.table(results);

  const strong =
    results.filter(
      (item) =>
        item.status === "STRONG"
    );

  const supported =
    results.filter(
      (item) =>
        item.status === "SUPPORTED"
    );

  const limited =
    results.filter(
      (item) =>
        item.status === "LIMITED"
    );

  const unsupported =
    results.filter(
      (item) =>
        item.status === "UNSUPPORTED"
    );

  console.log(
    "\n========================================"
  );

  console.log(
    "SUMMARY"
  );

  console.log(
    "========================================"
  );

  console.log(
    `STRONG routes: ${strong.length}`
  );

  console.log(
    `SUPPORTED routes: ${supported.length}`
  );

  console.log(
    `LIMITED routes: ${limited.length}`
  );

  console.log(
    `UNSUPPORTED routes: ${unsupported.length}`
  );

  console.log(
    `TOTAL directional routes: ${results.length}`
  );

  console.log(
    "\n========================================"
  );

  console.log(
    "RECOMMENDED FRONTEND ROUTES"
  );

  console.log(
    "Only STRONG + SUPPORTED"
  );

  console.log(
    "========================================\n"
  );

  const recommendedRoutes =
    results.filter(
      (item) =>
        item.status === "STRONG" ||
        item.status === "SUPPORTED"
    );

  for (
    const route of recommendedRoutes
  ) {
    console.log(
      `${route.origin} -> ${route.destination} | ${route.status} | ${route.predicted_stations}/${route.selected_stations} predictions | ${route.coverage_percent}% coverage`
    );
  }

  console.log(
    "\n========================================"
  );

  console.log(
    "SUPPORTED DESTINATIONS BY ORIGIN"
  );

  console.log(
    "========================================\n"
  );

  for (const origin of names) {
    const destinations =
      recommendedRoutes
        .filter(
          (route) =>
            route.origin ===
            origin
        )
        .map(
          (route) =>
            route.destination
        );

    console.log(
      `${origin}: ${
        destinations.length
          ? destinations.join(", ")
          : "NONE"
      }`
    );
  }

  process.exit(0);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});