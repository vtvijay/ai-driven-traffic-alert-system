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

const {
  getRouteTrafficEvents,
} = require("../src/services/traffic511.service");

const {
  calculateRouteScore,
} = require("../src/services/route-scoring.service");

const {
  recommendRoute,
} = require("../src/services/route-recommendation.service");

const {
  generateRouteExplanation,
} = require("../src/services/route-explanation.service");

const {
  generateAlertsForRoutes,
} = require("../src/services/traffic-alert.service");


// ---------------------------------------------------------
// Test locations
// ---------------------------------------------------------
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


// ---------------------------------------------------------
// Historical replay prediction time
// ---------------------------------------------------------
const predictionTime =
  "2025-03-17 08:00:00";


// ---------------------------------------------------------
// Analyze one candidate route
// ---------------------------------------------------------
const analyzeRoute = async (
  route,
  routeIndex,
  fastestDurationSeconds
) => {
  // Extract freeway numbers used by this route.
  const freeways =
    extractFreewaysFromRoute(route);


  // Find PeMS stations close to the route.
  const stationResult =
    await findStationsNearRoute(
      route.geometry,
      500,
      60,
      freeways
    );


  // Select representative stations so we do not
  // send every nearby station to the ML service.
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


  // -------------------------------------------------------
  // Route cannot be scored if no PeMS stations are found.
  // -------------------------------------------------------
  if (stationIds.length === 0) {
    return {
      route: routeIndex + 1,
      status: "no_stations",
      blocked: false,
      score: null,
    };
  }


  // -------------------------------------------------------
  // ML traffic prediction
  // -------------------------------------------------------
  const prediction =
    await getRouteTrafficPrediction(
      stationIds,
      predictionTime
    );


  // -------------------------------------------------------
  // Match live 511 incidents to this route
  // -------------------------------------------------------
  const incidents =
    await getRouteTrafficEvents(
      route.geometry,
      500
    );


  // -------------------------------------------------------
  // Calculate final route score
  // -------------------------------------------------------
  const score =
    calculateRouteScore({
      route,
      fastestDurationSeconds,
      congestionAnalysis:
        prediction.congestion_analysis,
      incidents,
    });


  // -------------------------------------------------------
  // Return normalized route-analysis result
  // -------------------------------------------------------
  return {
    route:
      routeIndex + 1,

    status:
      "scored",

    blocked:
      score.blocked,

    distance_km:
      Math.round(
        (route.distance / 1000) * 10
      ) / 10,

    duration_min:
      Math.round(
        (route.duration / 60) * 10
      ) / 10,

    station_count:
      stationIds.length,

    current_congestion:
      prediction
        .congestion_analysis
        .route_summary
        ?.current_congestion,

    predicted_congestion:
      prediction
        .congestion_analysis
        .route_summary
        ?.predicted_congestion,

    worst_predicted_congestion:
      prediction
        .congestion_analysis
        .worst_predicted_congestion,

    incident_count:
      incidents.length,

    incidents:
      incidents.map(
        (incident) => ({
          id:
            incident.id,

          type:
            incident.type,

          road:
            incident.road,

          direction:
            incident.direction,

          road_state:
            incident.road_state,

          lane_type:
            incident.lane_type,

          lane_status:
            incident.lane_status,

          advisory:
            incident.advisory,

          distance_to_route_m:
            incident.distance_to_route_m,
        })
      ),

    score:
      score.score,

    score_components:
      score.components,
  };
};


// ---------------------------------------------------------
// Main test
// ---------------------------------------------------------
const run = async () => {
  try {
    console.log(
      `Testing route recommendation: ${origin.name} -> ${destination.name}`
    );


    // -----------------------------------------------------
    // 1. Get up to 3 candidate routes from OSRM
    // -----------------------------------------------------
    const routeData =
      await getRoute(
        origin.lat,
        origin.lon,
        destination.lat,
        destination.lon,
        true
      );


    const routes =
      routeData.routes || [];


    if (!routes.length) {
      throw new Error(
        "No OSRM routes returned"
      );
    }


    console.log(
      `OSRM routes found: ${routes.length}`
    );


    // -----------------------------------------------------
    // 2. Determine fastest route for travel-time scoring
    // -----------------------------------------------------
    const fastestDurationSeconds =
      Math.min(
        ...routes.map(
          (route) =>
            route.duration
        )
      );


    // -----------------------------------------------------
    // 3. Analyze every candidate route
    // -----------------------------------------------------
    const results = [];


    for (
      let index = 0;
      index < routes.length;
      index++
    ) {
      console.log(
        `\nAnalyzing Route ${index + 1}...`
      );


      const result =
        await analyzeRoute(
          routes[index],
          index,
          fastestDurationSeconds
        );


      results.push(result);
    }


    // -----------------------------------------------------
    // 4. Print scoring results
    // -----------------------------------------------------
    console.log(
      "\n=============================="
    );

    console.log(
      "ROUTE SCORING RESULTS"
    );

    console.log(
      "=============================="
    );


    for (const result of results) {
      console.dir(
        result,
        {
          depth: null,
          colors: true,
        }
      );
    }


    // -----------------------------------------------------
    // 5. Rank routes and select recommendation
    // -----------------------------------------------------
    const recommendation =
      recommendRoute(
        results
      );


    // -----------------------------------------------------
    // 6. Generate human-readable explanation
    // -----------------------------------------------------
    const explanation =
      generateRouteExplanation(
        recommendation
      );

      const alerts =
  generateAlertsForRoutes(
    results
  );


    // -----------------------------------------------------
    // 7. Print recommendation
    // -----------------------------------------------------
    console.log(
      "\n=============================="
    );

    console.log(
      "ROUTE RECOMMENDATION"
    );

    console.log(
      "=============================="
    );


    console.dir(
      recommendation,
      {
        depth: null,
        colors: true,
      }
    );


    // -----------------------------------------------------
    // 8. Print explanation
    // -----------------------------------------------------
    console.log(
      "\n=============================="
    );

    console.log(
      "ROUTE EXPLANATION"
    );

    console.log(
      "=============================="
    );


    console.dir(
      explanation,
      {
        depth: null,
        colors: true,
      }
    );

    console.log(
  "\n=============================="
);

console.log(
  "TRAFFIC ALERTS"
);

console.log(
  "=============================="
);

console.dir(
  alerts,
  {
    depth: null,
    colors: true,
  }
);



    // -----------------------------------------------------
    // 9. Print compact final recommendation
    // -----------------------------------------------------
    if (
      recommendation
        .recommended_route
    ) {
      const bestRoute =
        recommendation
          .recommended_route;


      console.log(
        "\n⭐ RECOMMENDED ROUTE"
      );


      console.log(
        `Route: ${bestRoute.route}`
      );

      console.log(
        `Rank: ${bestRoute.rank}`
      );

      console.log(
        `Score: ${bestRoute.score}`
      );

      console.log(
        `Travel time: ${bestRoute.duration_min} min`
      );

      console.log(
        `Distance: ${bestRoute.distance_km} km`
      );

      console.log(
        `Current congestion: ${bestRoute.current_congestion}`
      );

      console.log(
        "Future congestion:",
        bestRoute.predicted_congestion
      );

      console.log(
        `Worst predicted congestion: ${bestRoute.worst_predicted_congestion}`
      );

      console.log(
        `511 incidents: ${bestRoute.incident_count}`
      );


      // ---------------------------------------------------
      // Print human-readable reasons
      // ---------------------------------------------------
      if (
        explanation
          ?.recommended_route
          ?.reasons
      ) {
        console.log(
          "\n💡 WHY THIS ROUTE?"
        );


        explanation
          .recommended_route
          .reasons
          .forEach(
            (reason) => {
              console.log(
                `- ${reason}`
              );
            }
          );
      }


      // ---------------------------------------------------
      // Explain alternatives
      // ---------------------------------------------------
      if (
        explanation
          ?.alternatives
          ?.length
      ) {
        console.log(
          "\nWHY NOT THE ALTERNATIVES?"
        );


        explanation
          .alternatives
          .forEach(
            (alternative) => {
              console.log(
                `\nRoute ${alternative.route}:`
              );


              alternative
                .reasons
                .forEach(
                  (reason) => {
                    console.log(
                      `- ${reason}`
                    );
                  }
                );
            }
          );
      }
    }


  } catch (error) {
    console.error(
      "Test failed:",
      error.message
    );
  }
};


run();