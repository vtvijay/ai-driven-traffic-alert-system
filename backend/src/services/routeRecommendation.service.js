const CONGESTION_WEIGHTS = {
  normal: 0,
  moderate: 1,
  heavy: 2,
  severe: 3,
};

const CONGESTION_MINUTE_PENALTIES = {
  normal: 0,
  moderate: 4,
  heavy: 10,
  severe: 18,
};


function getCongestionBurden(
  trafficIntelligence
) {
  const stations =
    trafficIntelligence?.stations || [];

  if (stations.length === 0) {
    return {
      averageSeverity: 0,
      worstSeverity: 0,
      congestedStations: 0,
    };
  }

  let totalSeverity = 0;
  let predictionCount = 0;
  let worstSeverity = 0;
  let congestedStations = 0;

  for (const station of stations) {
    const levels = Object.values(
      station.predicted_congestion || {}
    );

    let stationWorst = 0;

    for (const level of levels) {
      const severity =
        CONGESTION_WEIGHTS[level] ?? 0;

      totalSeverity += severity;
      predictionCount += 1;

      stationWorst = Math.max(
        stationWorst,
        severity
      );

      worstSeverity = Math.max(
        worstSeverity,
        severity
      );
    }

    if (stationWorst >= 1) {
      congestedStations += 1;
    }
  }

  return {
    averageSeverity:
      predictionCount > 0
        ? totalSeverity / predictionCount
        : 0,

    worstSeverity,

    congestedStations,
  };
}


function scoreRoute({
  durationSeconds,
  trafficIntelligence,
}) {
  const baseMinutes =
    durationSeconds / 60;

  const overallCongestion =
    trafficIntelligence?.overall_congestion ||
    "normal";

  const burden =
    getCongestionBurden(
      trafficIntelligence
    );

  const overallPenalty =
    CONGESTION_MINUTE_PENALTIES[
      overallCongestion
    ] ?? 0;

  const distributedPenalty =
    burden.averageSeverity * 3;

  const routeScore =
    baseMinutes +
    overallPenalty +
    distributedPenalty;

  return {
    base_minutes:
      Number(baseMinutes.toFixed(2)),

    congestion_penalty_minutes:
      Number(
        (
          overallPenalty +
          distributedPenalty
        ).toFixed(2)
      ),

    score:
      Number(routeScore.toFixed(2)),

    overall_congestion:
      overallCongestion,

    average_congestion_severity:
      Number(
        burden.averageSeverity.toFixed(2)
      ),

    congested_station_count:
      burden.congestedStations,
  };
}


function recommendRoute(
  primaryRoute,
  alternativeRoute
) {
  const primaryScore = scoreRoute({
    durationSeconds:
      primaryRoute.route.duration,
    trafficIntelligence:
      primaryRoute.traffic_intelligence,
  });

  const alternativeScore = scoreRoute({
    durationSeconds:
      alternativeRoute.route.duration,
    trafficIntelligence:
      alternativeRoute.traffic_intelligence,
  });

  const useAlternative =
    alternativeScore.score <
    primaryScore.score;

  const recommendedRoute =
    useAlternative
      ? "alternative"
      : "primary";

  const savings =
    Math.abs(
      primaryScore.score -
      alternativeScore.score
    );

  return {
    recommended_route:
      recommendedRoute,

    recommendation:
      useAlternative
        ? "Alternative route recommended"
        : "Keep primary route",

    estimated_score_difference_minutes:
      Number(savings.toFixed(2)),

    primary: primaryScore,
    alternative: alternativeScore,
  };
}


module.exports = {
  scoreRoute,
  recommendRoute,
};
