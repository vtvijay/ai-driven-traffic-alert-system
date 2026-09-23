// ---------------------------------------------------------
// Route Explanation Service
//
// Purpose:
// - Explain why the recommended route won
// - Explain why the alternatives were not selected
// - Convert scoring output into human-readable reasons
// ---------------------------------------------------------


// ---------------------------------------------------------
// Helper: format congestion text
// ---------------------------------------------------------
const formatCongestion = (value) => {
  if (!value) {
    return "unknown";
  }

  return String(value)
    .replace(/_/g, " ")
    .toLowerCase();
};


// ---------------------------------------------------------
// Build explanation for recommended route
// ---------------------------------------------------------
const buildRecommendedReasons = (
  recommendedRoute,
  alternatives = []
) => {
  const reasons = [];

  if (!recommendedRoute) {
    return reasons;
  }


  // -------------------------------------------------------
  // Future traffic explanation
  // -------------------------------------------------------
  const predicted =
    recommendedRoute.predicted_congestion || {};

  const predictedValues =
    Object.values(predicted);

  if (
    predictedValues.length > 0 &&
    predictedValues.every(
      (level) =>
        level === "free_flow" ||
        level === "normal"
    )
  ) {
    reasons.push(
      "Predicted traffic remains free-flowing or normal over the next 15, 30, and 60 minutes."
    );
  } else if (
    predictedValues.length > 0
  ) {
    reasons.push(
      "Future traffic conditions were considered across the 15, 30, and 60 minute prediction horizons."
    );
  }


  // -------------------------------------------------------
  // Hotspot explanation
  // -------------------------------------------------------
  const worst =
    recommendedRoute
      .worst_predicted_congestion;

  if (
    worst === "free_flow" ||
    worst === "normal"
  ) {
    reasons.push(
      "No significant predicted congestion hotspot was detected on this route."
    );
  } else if (worst) {
    reasons.push(
      `The worst predicted traffic condition on this route is ${formatCongestion(
        worst
      )}.`
    );
  }


  // -------------------------------------------------------
  // Incident explanation
  // -------------------------------------------------------
  if (
    Number(
      recommendedRoute.incident_count || 0
    ) === 0
  ) {
    reasons.push(
      "No matching live 511 traffic incidents were detected along this route."
    );
  } else {
    reasons.push(
      `${recommendedRoute.incident_count} matching live 511 traffic incident(s) were detected and included in the route score.`
    );
  }


  // -------------------------------------------------------
  // Compare with fastest alternative
  // -------------------------------------------------------
  const allRoutes = [
    recommendedRoute,
    ...alternatives,
  ];

  const fastestRoute =
    allRoutes.reduce(
      (fastest, route) => {
        if (!fastest) {
          return route;
        }

        return Number(
          route.duration_min
        ) <
          Number(
            fastest.duration_min
          )
          ? route
          : fastest;
      },
      null
    );


  if (
    fastestRoute &&
    fastestRoute.route !==
      recommendedRoute.route
  ) {
    const timeDifference =
      Number(
        recommendedRoute.duration_min
      ) -
      Number(
        fastestRoute.duration_min
      );

    if (timeDifference > 0) {
      reasons.push(
        `This route is approximately ${timeDifference.toFixed(
          1
        )} minutes slower than the fastest route, but it achieved the lowest overall traffic-risk score.`
      );
    }
  } else {
    reasons.push(
      "This route is also the fastest available eligible route."
    );
  }


  // -------------------------------------------------------
  // Overall score explanation
  // -------------------------------------------------------
  reasons.push(
    `It received the best overall route score of ${recommendedRoute.score}, where lower scores indicate a better route.`
  );


  return reasons;
};


// ---------------------------------------------------------
// Build explanation for an alternative route
// ---------------------------------------------------------
const buildAlternativeReasons = (
  alternative,
  recommendedRoute
) => {
  const reasons = [];

  if (
    !alternative ||
    !recommendedRoute
  ) {
    return reasons;
  }


  // -------------------------------------------------------
  // Travel-time comparison
  // -------------------------------------------------------
  const timeDifference =
    Number(
      alternative.duration_min
    ) -
    Number(
      recommendedRoute.duration_min
    );

  if (timeDifference > 0) {
    reasons.push(
      `It is approximately ${timeDifference.toFixed(
        1
      )} minutes slower than the recommended route.`
    );
  } else if (timeDifference < 0) {
    reasons.push(
      `It is approximately ${Math.abs(
        timeDifference
      ).toFixed(
        1
      )} minutes faster than the recommended route, but other traffic-risk factors increased its score.`
    );
  }


  // -------------------------------------------------------
  // Hotspot comparison
  // -------------------------------------------------------
  const alternativeWorst =
    alternative
      .worst_predicted_congestion;

  const recommendedWorst =
    recommendedRoute
      .worst_predicted_congestion;

  if (
    alternativeWorst &&
    alternativeWorst !==
      recommendedWorst
  ) {
    reasons.push(
      `Its worst predicted traffic condition is ${formatCongestion(
        alternativeWorst
      )}, compared with ${formatCongestion(
        recommendedWorst
      )} on the recommended route.`
    );
  }


  // -------------------------------------------------------
  // Incident comparison
  // -------------------------------------------------------
  const alternativeIncidents =
    Number(
      alternative.incident_count || 0
    );

  const recommendedIncidents =
    Number(
      recommendedRoute.incident_count || 0
    );

  if (
    alternativeIncidents >
    recommendedIncidents
  ) {
    reasons.push(
      `It has more matching live 511 incidents than the recommended route.`
    );
  }


  // -------------------------------------------------------
  // Score comparison
  // -------------------------------------------------------
  const scoreDifference =
    Number(
      alternative.score
    ) -
    Number(
      recommendedRoute.score
    );

  if (
    Number.isFinite(
      scoreDifference
    ) &&
    scoreDifference > 0
  ) {
    reasons.push(
      `Its overall route score is ${alternative.score}, which is ${scoreDifference.toFixed(
        2
      )} points higher than the recommended route.`
    );
  }


  return reasons;
};


// ---------------------------------------------------------
// Main explanation builder
// ---------------------------------------------------------
const generateRouteExplanation = (
  recommendation
) => {
  if (
    !recommendation ||
    recommendation.status !==
      "recommended" ||
    !recommendation
      .recommended_route
  ) {
    return {
      status:
        "no_explanation",

      recommended_route:
        null,

      alternatives: [],

      message:
        "No route recommendation is available to explain.",
    };
  }


  const recommendedRoute =
    recommendation
      .recommended_route;

  const alternatives =
    recommendation
      .alternatives || [];


  const recommendedExplanation = {
    route:
      recommendedRoute.route,

    reasons:
      buildRecommendedReasons(
        recommendedRoute,
        alternatives
      ),
  };


  const alternativeExplanations =
    alternatives.map(
      (alternative) => ({
        route:
          alternative.route,

        reasons:
          buildAlternativeReasons(
            alternative,
            recommendedRoute
          ),
      })
    );


  return {
    status:
      "explained",

    recommended_route:
      recommendedExplanation,

    alternatives:
      alternativeExplanations,
  };
};


// ---------------------------------------------------------
// Exports
// ---------------------------------------------------------
module.exports = {
  generateRouteExplanation,
  buildRecommendedReasons,
  buildAlternativeReasons,
};