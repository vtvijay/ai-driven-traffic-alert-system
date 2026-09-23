// ---------------------------------------------------------
// Traffic Alert Service
//
// Purpose:
// - Generate route-level traffic alerts
// - Use current congestion
// - Use predicted congestion
// - Use 511 incidents
// - Detect blocked routes
// ---------------------------------------------------------


// ---------------------------------------------------------
// Congestion severity order
// ---------------------------------------------------------
const CONGESTION_LEVELS = {
  free_flow: 0,
  normal: 1,
  moderate: 2,
  congested: 3,
  heavy: 4,
  unknown: -1,
};


// ---------------------------------------------------------
// Create one normalized alert
// ---------------------------------------------------------
const createAlert = ({
  type,
  severity,
  title,
  message,
  route,
  horizon = null,
  source = "system",
  metadata = {},
}) => {
  return {
    type,
    severity,
    title,
    message,
    route,
    horizon,
    source,
    metadata,
  };
};


// ---------------------------------------------------------
// Current traffic alert
// ---------------------------------------------------------
const buildCurrentTrafficAlert = (
  routeResult
) => {
  const congestion =
    routeResult
      ?.current_congestion;

  if (!congestion) {
    return null;
  }

  if (
    congestion === "free_flow" ||
    congestion === "normal"
  ) {
    return null;
  }

  const severity =
    congestion === "heavy"
      ? "high"
      : congestion === "congested"
        ? "medium"
        : "low";

  return createAlert({
    type:
      "current_congestion",

    severity,

    title:
      "Current traffic congestion",

    message:
      `Route ${routeResult.route} currently has ${congestion.replace(
        /_/g,
        " "
      )} traffic.`,

    route:
      routeResult.route,

    source:
      "traffic",
  });
};


// ---------------------------------------------------------
// Future congestion alerts
// ---------------------------------------------------------
const buildPredictionAlerts = (
  routeResult
) => {
  const alerts = [];

  const predicted =
    routeResult
      ?.predicted_congestion || {};

  for (
    const [
      horizon,
      congestion,
    ] of Object.entries(
      predicted
    )
  ) {
    if (
      !congestion ||
      congestion === "free_flow" ||
      congestion === "normal"
    ) {
      continue;
    }

    const severity =
      congestion === "heavy"
        ? "high"
        : congestion === "congested"
          ? "medium"
          : "low";

    alerts.push(
      createAlert({
        type:
          "predicted_congestion",

        severity,

        title:
          "Predicted traffic congestion",

        message:
          `Route ${routeResult.route} is expected to have ${congestion.replace(
            /_/g,
            " "
          )} traffic in ${horizon}.`,

        route:
          routeResult.route,

        horizon,

        source:
          "ml_prediction",
      })
    );
  }

  return alerts;
};


// ---------------------------------------------------------
// Hotspot alert
// ---------------------------------------------------------
const buildHotspotAlert = (
  routeResult
) => {
  const worst =
    routeResult
      ?.worst_predicted_congestion;

  if (
    !worst ||
    worst === "free_flow" ||
    worst === "normal"
  ) {
    return null;
  }

  const severity =
    worst === "heavy"
      ? "high"
      : worst === "congested"
        ? "medium"
        : "low";

  return createAlert({
    type:
      "predicted_hotspot",

    severity,

    title:
      "Predicted traffic hotspot",

    message:
      `A ${worst.replace(
        /_/g,
        " "
      )} traffic hotspot is predicted somewhere along Route ${routeResult.route}.`,

    route:
      routeResult.route,

    source:
      "ml_prediction",
  });
};


// ---------------------------------------------------------
// 511 incident alerts
// ---------------------------------------------------------
const buildIncidentAlerts = (
  routeResult
) => {
  const incidents =
    routeResult
      ?.incidents || [];

  return incidents.map(
    (incident) => {
      const blocked =
        routeResult
          ?.blocked === true;

      return createAlert({
        type:
          blocked
            ? "route_blocked"
            : "traffic_incident",

        severity:
          blocked
            ? "critical"
            : "medium",

        title:
          blocked
            ? "Route blocked"
            : "Traffic incident detected",

        message:
          blocked
            ? `Route ${routeResult.route} is blocked because of a traffic incident or road closure.`
            : `${String(
              incident.type || "traffic incident"
            )
              .replace(
                /_/g,
                " "
              )
              .toLowerCase()} detected near Route ${routeResult.route}.`,

        route:
          routeResult.route,

        source:
          "511",

        metadata: {
          incident_id:
            incident.id,

          road:
            incident.road,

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
        },
      });
    }
  );
};


// ---------------------------------------------------------
// Main route alert generator
// ---------------------------------------------------------
const generateRouteAlerts = (
  routeResult
) => {
  if (!routeResult) {
    return [];
  }

  const alerts = [];


  // -------------------------------------------------------
  // Hard closure / blocked route
  // -------------------------------------------------------
  if (
    routeResult.blocked === true &&
    (
      !Array.isArray(
        routeResult.incidents
      ) ||
      routeResult.incidents.length === 0
    )
  ) {
    alerts.push(
      createAlert({
        type:
          "route_blocked",

        severity:
          "critical",

        title:
          "Route blocked",

        message:
          `Route ${routeResult.route} is currently unavailable because of a blocking traffic condition.`,

        route:
          routeResult.route,

        source:
          "system",
      })
    );
  }


  const currentAlert =
    buildCurrentTrafficAlert(
      routeResult
    );

  if (currentAlert) {
    alerts.push(
      currentAlert
    );
  }


  alerts.push(
    ...buildPredictionAlerts(
      routeResult
    )
  );


  const hotspotAlert =
    buildHotspotAlert(
      routeResult
    );

  if (hotspotAlert) {
    alerts.push(
      hotspotAlert
    );
  }


  alerts.push(
    ...buildIncidentAlerts(
      routeResult
    )
  );


  return alerts;
};


// ---------------------------------------------------------
// Generate alerts for many routes
// ---------------------------------------------------------
const generateAlertsForRoutes = (
  routeResults = []
) => {
  const allAlerts =
    routeResults.flatMap(
      generateRouteAlerts
    );

  return {
    alert_count:
      allAlerts.length,

    alerts:
      allAlerts,
  };
};


// ---------------------------------------------------------
// Exports
// ---------------------------------------------------------
module.exports = {
  generateRouteAlerts,
  generateAlertsForRoutes,
  buildCurrentTrafficAlert,
  buildPredictionAlerts,
  buildHotspotAlert,
  buildIncidentAlerts,
};