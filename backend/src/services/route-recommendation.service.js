// ---------------------------------------------------------
// Route Recommendation Service
//
// Purpose:
// - Accept already-analyzed/scored route candidates
// - Exclude blocked routes
// - Sort valid routes by score
// - Recommend the best route
//
// Lower score = better route
// ---------------------------------------------------------


// ---------------------------------------------------------
// Check whether a route can participate
// in recommendation.
// ---------------------------------------------------------
const isRouteEligible = (routeResult) => {
  if (!routeResult) {
    return false;
  }

  if (
    routeResult.status &&
    routeResult.status !== "scored"
  ) {
    return false;
  }

  if (routeResult.blocked === true) {
    return false;
  }

  if (
    routeResult.score === null ||
    routeResult.score === undefined
  ) {
    return false;
  }

  if (
    !Number.isFinite(
      Number(routeResult.score)
    )
  ) {
    return false;
  }

  return true;
};


// ---------------------------------------------------------
// Sort valid routes.
//
// Primary rule:
// lowest score wins.
//
// Tie-breakers:
// 1. shorter duration
// 2. shorter distance
//
// This gives us deterministic behaviour
// when two route scores are equal.
// ---------------------------------------------------------
const sortEligibleRoutes = (
  routes = []
) => {
  return [...routes].sort(
    (a, b) => {
      const scoreDifference =
        Number(a.score) -
        Number(b.score);

      if (
        Math.abs(
          scoreDifference
        ) > 0.0001
      ) {
        return scoreDifference;
      }


      const durationA =
        Number(
          a.duration_min ??
          Infinity
        );

      const durationB =
        Number(
          b.duration_min ??
          Infinity
        );

      if (
        durationA !== durationB
      ) {
        return (
          durationA -
          durationB
        );
      }


      const distanceA =
        Number(
          a.distance_km ??
          Infinity
        );

      const distanceB =
        Number(
          b.distance_km ??
          Infinity
        );

      return (
        distanceA -
        distanceB
      );
    }
  );
};


// ---------------------------------------------------------
// Generate route recommendation
// ---------------------------------------------------------
const recommendRoute = (
  routeResults = []
) => {
  if (
    !Array.isArray(routeResults) ||
    routeResults.length === 0
  ) {
    return {
      status:
        "no_routes",
      recommended_route:
        null,
      alternatives: [],
      blocked_routes: [],
      message:
        "No route candidates were available for recommendation.",
    };
  }


  const eligibleRoutes =
    routeResults.filter(
      isRouteEligible
    );


  const blockedRoutes =
    routeResults.filter(
      (route) =>
        route?.blocked === true
    );


  const unavailableRoutes =
    routeResults.filter(
      (route) =>
        !isRouteEligible(route) &&
        route?.blocked !== true
    );


  // -------------------------------------------------------
  // No usable route remains.
  // -------------------------------------------------------
  if (
    eligibleRoutes.length === 0
  ) {
    return {
      status:
        "no_eligible_route",

      recommended_route:
        null,

      alternatives: [],

      blocked_routes:
        blockedRoutes,

      unavailable_routes:
        unavailableRoutes,

      message:
        "No eligible route is currently available for recommendation.",
    };
  }


  // -------------------------------------------------------
  // Sort candidates by final route score.
  // -------------------------------------------------------
  const rankedRoutes =
    sortEligibleRoutes(
      eligibleRoutes
    );


  const recommendedRoute =
    rankedRoutes[0];


  const alternatives =
    rankedRoutes.slice(1);


  // -------------------------------------------------------
  // Add ranking information.
  // -------------------------------------------------------
  const rankedWithPosition =
    rankedRoutes.map(
      (route, index) => ({
        ...route,
        rank:
          index + 1,
        recommended:
          index === 0,
      })
    );


  return {
    status:
      "recommended",

    recommended_route:
      rankedWithPosition[0],

    alternatives:
      rankedWithPosition.slice(1),

    blocked_routes:
      blockedRoutes,

    unavailable_routes:
      unavailableRoutes,

    candidate_count:
      routeResults.length,

    eligible_count:
      eligibleRoutes.length,

    blocked_count:
      blockedRoutes.length,

    message:
      `Route ${recommendedRoute.route} is recommended with the lowest score of ${recommendedRoute.score}.`,
  };
};


// ---------------------------------------------------------
// Exports
// ---------------------------------------------------------
module.exports = {
  recommendRoute,
  isRouteEligible,
  sortEligibleRoutes,
};