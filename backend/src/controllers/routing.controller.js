const {
  getRoute,
  extractFreewaysFromRoute,
} = require("../services/routing.service");

const {
  findStationsNearRoute,
} = require("../services/station.service");

const {
  selectRepresentativeStations,
} = require("../services/stationSelection.service");

const {
  getRouteTrafficPrediction,
} = require("../services/ml.service");

const {
  getRouteTrafficEvents,
} = require("../services/traffic511.service");

const {
  calculateRouteScore,
} = require("../services/route-scoring.service");

const {
  recommendRoute,
} = require("../services/route-recommendation.service");

const {
  generateRouteExplanation,
} = require("../services/route-explanation.service");

const {
  generateAlertsForRoutes,
} = require("../services/traffic-alert.service");

const {
  getCache,
  setCache,
  buildCacheKey,
} = require("../services/cache.service");


// ---------------------------------------------------------
// Cache settings
// ---------------------------------------------------------

// Full route intelligence contains live 511 information,
// so keep this cache deliberately short.
const ROUTE_CACHE_TTL_SECONDS = 60;


// ---------------------------------------------------------
// Validate coordinates
// ---------------------------------------------------------
const isValidLatitude = (value) =>
  Number.isFinite(value) &&
  value >= -90 &&
  value <= 90;


const isValidLongitude = (value) =>
  Number.isFinite(value) &&
  value >= -180 &&
  value <= 180;


// ---------------------------------------------------------
// Analyze one OSRM candidate route
// ---------------------------------------------------------
const analyzeRoute = async ({
  route,
  routeIndex,
  fastestDurationSeconds,
  predictionTime,
}) => {
  const routeNumber =
    routeIndex + 1;


  // -------------------------------------------------------
  // Extract freeway numbers from OSRM route
  // -------------------------------------------------------
  const freeways =
    extractFreewaysFromRoute(route);


  // -------------------------------------------------------
  // Find nearby PeMS stations
  // -------------------------------------------------------
  const stationResult =
    await findStationsNearRoute(
      route.geometry,
      500,
      60,
      freeways
    );


  // -------------------------------------------------------
  // Choose representative stations
  // -------------------------------------------------------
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
  // If no PeMS stations are available,
  // the route cannot receive an ML score.
  // -------------------------------------------------------
  if (stationIds.length === 0) {
    return {
      route:
        routeNumber,

      status:
        "no_stations",

      blocked:
        false,

      score:
        null,

      distance_km:
        Number(
          (
            route.distance /
            1000
          ).toFixed(1)
        ),

      duration_min:
        Number(
          (
            route.duration /
            60
          ).toFixed(1)
        ),

      geometry:
        route.geometry,

      freeways,

      station_count:
        0,

      current_congestion:
        null,

      predicted_congestion:
        null,

      worst_predicted_congestion:
        null,

      incident_count:
        0,

      incidents:
        [],

      score_components:
        null,
    };
  }


  // -------------------------------------------------------
  // ML prediction
  // -------------------------------------------------------
  const prediction =
    await getRouteTrafficPrediction(
      stationIds,
      predictionTime
    );


  // -------------------------------------------------------
  // Match live 511 events to THIS route
  // -------------------------------------------------------
  const incidents =
    await getRouteTrafficEvents(
      route.geometry,
      500
    );


  // -------------------------------------------------------
  // Score route
  // -------------------------------------------------------
  const scoreResult =
    calculateRouteScore({
      route,

      fastestDurationSeconds,

      congestionAnalysis:
        prediction
          .congestion_analysis,

      incidents,
    });


  // -------------------------------------------------------
  // Normalize incident response
  // -------------------------------------------------------
  const normalizedIncidents =
    incidents.map(
      (incident) => ({
        id:
          incident.id,

        type:
          incident.type,

        subtype:
          incident.subtype,

        road:
          incident.road,

        direction:
          incident.direction,

        route_direction:
          incident.route_direction,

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
    );


  // -------------------------------------------------------
  // Return production route result
  // -------------------------------------------------------
  return {
    route:
      routeNumber,

    status:
      "scored",

    blocked:
      scoreResult.blocked,

    score:
      scoreResult.score,

    distance_km:
      Number(
        (
          route.distance /
          1000
        ).toFixed(1)
      ),

    duration_min:
      Number(
        (
          route.duration /
          60
        ).toFixed(1)
      ),

    geometry:
      route.geometry,

    freeways,

    station_count:
      stationIds.length,

    selected_station_ids:
      stationIds,

    current_congestion:
      prediction
        .congestion_analysis
        ?.route_summary
        ?.current_congestion ??
      null,

    current_speed:
      prediction
        .congestion_analysis
        ?.route_summary
        ?.current_speed ??
      null,

    predicted_speed:
      prediction
        .congestion_analysis
        ?.route_summary
        ?.predictions ??
      null,

    predicted_congestion:
      prediction
        .congestion_analysis
        ?.route_summary
        ?.predicted_congestion ??
      null,

    worst_predicted_congestion:
      prediction
        .congestion_analysis
        ?.worst_predicted_congestion ??
      null,

    worst_station:
      prediction
        .congestion_analysis
        ?.worst_station ??
      null,

    incident_count:
      normalizedIncidents.length,

    incidents:
      normalizedIncidents,

    score_components:
      scoreResult.components,
  };
};


// ---------------------------------------------------------
// POST /api/routing/route
// ---------------------------------------------------------
const getDrivingRoute = async (
  req,
  res
) => {
  try {
    const {
      originLat,
      originLon,
      destLat,
      destLon,
      predictionTime,
    } = req.body;


    const originLatitude =
      Number(originLat);

    const originLongitude =
      Number(originLon);

    const destinationLatitude =
      Number(destLat);

    const destinationLongitude =
      Number(destLon);


    // -----------------------------------------------------
    // Validate coordinates
    // -----------------------------------------------------
    if (
      !isValidLatitude(
        originLatitude
      ) ||
      !isValidLongitude(
        originLongitude
      ) ||
      !isValidLatitude(
        destinationLatitude
      ) ||
      !isValidLongitude(
        destinationLongitude
      )
    ) {
      return res
        .status(400)
        .json({
          success:
            false,

          message:
            "Valid originLat, originLon, destLat, and destLon values are required",
        });
    }


    // -----------------------------------------------------
    // Historical replay time for current project stage
    // -----------------------------------------------------
    const replayPredictionTime =
      predictionTime ||
      "2025-03-17 08:00:00";


    // -----------------------------------------------------
    // Build deterministic Redis cache key
    // -----------------------------------------------------
    const cacheKey =
      buildCacheKey(
        "route_intelligence",
        [
          originLatitude.toFixed(5),
          originLongitude.toFixed(5),
          destinationLatitude.toFixed(5),
          destinationLongitude.toFixed(5),
          replayPredictionTime,
        ]
      );


    // -----------------------------------------------------
    // Redis lookup
    // -----------------------------------------------------
    const cachedResult =
      await getCache(
        cacheKey
      );


    if (cachedResult) {
      console.log(
        `⚡ Redis cache HIT: ${cacheKey}`
      );

      return res
        .status(200)
        .json({
          ...cachedResult,

          cache: {
            hit:
              true,

            ttl_seconds:
              ROUTE_CACHE_TTL_SECONDS,
          },
        });
    }


    console.log(
      `🧠 Redis cache MISS: ${cacheKey}`
    );


    // -----------------------------------------------------
    // STEP 1
    // Get up to 3 candidate routes from OSRM
    // -----------------------------------------------------
    const routeData =
      await getRoute(
        originLatitude,
        originLongitude,
        destinationLatitude,
        destinationLongitude,
        true
      );


    const routes =
      routeData.routes ||
      [];


    if (
      routes.length === 0
    ) {
      return res
        .status(404)
        .json({
          success:
            false,

          message:
            "No driving route was found",
        });
    }


    // -----------------------------------------------------
    // STEP 2
    // Determine fastest OSRM route
    // -----------------------------------------------------
    const fastestDurationSeconds =
      Math.min(
        ...routes.map(
          (route) =>
            route.duration
        )
      );


    // -----------------------------------------------------
    // STEP 3
    // Analyze every candidate route
    // -----------------------------------------------------
    const routeResults =
      [];


    for (
      let index = 0;
      index <
      routes.length;
      index++
    ) {
      console.log(
        `Analyzing Route ${
          index + 1
        }/${routes.length}`
      );


      const result =
        await analyzeRoute({
          route:
            routes[index],

          routeIndex:
            index,

          fastestDurationSeconds,

          predictionTime:
            replayPredictionTime,
        });


      routeResults.push(
        result
      );
    }


    // -----------------------------------------------------
    // STEP 4
    // Rank routes
    // -----------------------------------------------------
    const recommendation =
      recommendRoute(
        routeResults
      );


    // -----------------------------------------------------
    // STEP 5
    // Explain recommendation
    // -----------------------------------------------------
    const explanation =
      generateRouteExplanation(
        recommendation
      );


    // -----------------------------------------------------
    // STEP 6
    // Generate traffic alerts
    // -----------------------------------------------------
    const alerts =
      generateAlertsForRoutes(
        routeResults
      );


    // -----------------------------------------------------
    // STEP 7
    // Build final frontend-ready response
    // -----------------------------------------------------
    const responseData = {
      success:
        true,

      data_modes: {
        traffic:
          "historical_replay",

        incidents:
          "live_511",
      },

      prediction_time:
        replayPredictionTime,

      available_route_count:
        routes.length,

      analyzed_route_count:
        routeResults.length,

      routes:
        routeResults,

      route_recommendation:
        recommendation,

      explanation,

      alerts,

      cache: {
        hit:
          false,

        ttl_seconds:
          ROUTE_CACHE_TTL_SECONDS,
      },
    };


    // -----------------------------------------------------
    // STEP 8
    // Store complete result in Redis
    // -----------------------------------------------------
    await setCache(
      cacheKey,
      responseData,
      ROUTE_CACHE_TTL_SECONDS
    );


    // -----------------------------------------------------
    // STEP 9
    // Return result
    // -----------------------------------------------------
    return res
      .status(200)
      .json(
        responseData
      );

  } catch (error) {
    console.error(
      "Routing Error:",
      error
    );


    return res
      .status(500)
      .json({
        success:
          false,

        message:
          "Route intelligence pipeline failed",

        error:
          error.message,
      });
  }
};


module.exports = {
  getDrivingRoute,
};