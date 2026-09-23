const pool = require("../config/database");


const getPredictionSeverity = (predictions) => {
  const speed15 =
    predictions?.["15min"] ??
    predictions?.["15_minutes"]?.predicted_speed_mph;

  const speed30 =
    predictions?.["30min"] ??
    predictions?.["30_minutes"]?.predicted_speed_mph;

  const speed60 =
    predictions?.["60min"] ??
    predictions?.["60_minutes"]?.predicted_speed_mph;

  const lowestPredictedSpeed = Math.min(
    speed15,
    speed30,
    speed60
  );

  if (lowestPredictedSpeed < 20) {
    return {
      level: "CRITICAL",
      reason: "Very severe congestion predicted",
      lowestPredictedSpeed,
    };
  }

  if (lowestPredictedSpeed < 35) {
    return {
      level: "HIGH",
      reason: "Heavy congestion predicted",
      lowestPredictedSpeed,
    };
  }

  if (lowestPredictedSpeed < 50) {
    return {
      level: "MODERATE",
      reason: "Moderate congestion predicted",
      lowestPredictedSpeed,
    };
  }

  return {
    level: "LOW",
    reason:
      "Traffic conditions expected to remain relatively normal",
    lowestPredictedSpeed,
  };
};


const normalizeRoadNumber = (roadName) => {
  if (!roadName) {
    return null;
  }

  const match = String(roadName).match(/\d+/);

  return match ? match[0] : null;
};


const normalizeDirection = (directionText) => {
  if (!directionText) {
    return [];
  }

  const text = String(directionText).toLowerCase();

  const directions = [];

  if (text.includes("north")) directions.push("N");
  if (text.includes("south")) directions.push("S");
  if (text.includes("east")) directions.push("E");
  if (text.includes("west")) directions.push("W");

  return directions;
};


const findRelevantIncidents = (
  incidents,
  freeway,
  stationDirection
) => {
  const targetFreeway = String(freeway);

  return incidents.filter((incident) => {
    const incidentFreeway =
      normalizeRoadNumber(incident.road);

    const freewayMatches =
      incidentFreeway === targetFreeway;

    const incidentDirections =
      normalizeDirection(incident.direction);

    const directionMatches =
      incidentDirections.includes(stationDirection);

    return freewayMatches && directionMatches;
  });
};


const getIncidentSeverity = (incidents) => {
  if (!incidents.length) {
    return {
      level: "NONE",
      reason: "No relevant live incidents detected",
    };
  }

  const severityRank = {
    Minor: 1,
    Moderate: 2,
    Major: 3,
    Severe: 4,
  };

  let highestIncident = incidents[0];

  for (const incident of incidents) {
    const currentRank =
      severityRank[incident.severity] || 0;

    const highestRank =
      severityRank[highestIncident.severity] || 0;

    if (currentRank > highestRank) {
      highestIncident = incident;
    }
  }

  return {
    level:
      highestIncident.severity || "UNKNOWN",

    reason:
      highestIncident.headline ||
      highestIncident.subtype ||
      "Live traffic incident detected",
  };
};


const findNearbyIncidents = async (
  incidents,
  stationId,
  maxDistanceMeters = 10000
) => {
  const stationResult = await pool.query(
    `
    SELECT
      station_id,
      freeway,
      direction,
      ST_Y(location::geometry) AS latitude,
      ST_X(location::geometry) AS longitude
    FROM pems_stations
    WHERE station_id = $1
    `,
    [stationId]
  );

  if (stationResult.rows.length === 0) {
    throw new Error(
      `PeMS station ${stationId} not found`
    );
  }

  const station = stationResult.rows[0];

  const nearbyIncidents = [];

  let incidentsWithCoordinates = 0;

  for (const incident of incidents) {
    if (
      incident.latitude == null ||
      incident.longitude == null
    ) {
      continue;
    }

    incidentsWithCoordinates++;

    const distanceResult = await pool.query(
      `
      SELECT ST_Distance(
        ST_SetSRID(
          ST_MakePoint($1, $2),
          4326
        )::geography,
        ST_SetSRID(
          ST_MakePoint($3, $4),
          4326
        )::geography
      ) AS distance_meters
      `,
      [
        station.longitude,
        station.latitude,
        incident.longitude,
        incident.latitude,
      ]
    );

    const distanceMeters = Number(
      distanceResult.rows[0].distance_meters
    );

    if (
      distanceMeters <= maxDistanceMeters
    ) {
      nearbyIncidents.push({
        ...incident,

        distance_meters:
          Math.round(distanceMeters),

        distance_km:
          Math.round(
            (distanceMeters / 1000) * 100
          ) / 100,
      });
    }
  }

  return {
    station,

    incidents: nearbyIncidents,

    geographic_analysis: {
      total_511_incidents:
        incidents.length,

      incidents_with_coordinates:
        incidentsWithCoordinates,

      search_radius_km:
        maxDistanceMeters / 1000,

      incidents_within_radius:
        nearbyIncidents.length,
    },
  };
};


const buildTrafficAlert = ({
  predictions,
  incidents,
  freeway,
  stationDirection,
}) => {
  const predictionSeverity =
    getPredictionSeverity(predictions);

  const relevantIncidents =
    findRelevantIncidents(
      incidents,
      freeway,
      stationDirection
    );

  const incidentSeverity =
    getIncidentSeverity(
      relevantIncidents
    );

  let alertLevel =
    predictionSeverity.level;

  const hasMajorIncident =
    relevantIncidents.some(
      (incident) =>
        incident.severity === "Major" ||
        incident.severity === "Severe"
    );

  if (
    hasMajorIncident &&
    predictionSeverity.level === "LOW"
  ) {
    alertLevel = "MODERATE";
  }

  if (
    hasMajorIncident &&
    (
      predictionSeverity.level === "MODERATE" ||
      predictionSeverity.level === "HIGH"
    )
  ) {
    alertLevel = "HIGH";
  }

  if (
    hasMajorIncident &&
    predictionSeverity.level === "CRITICAL"
  ) {
    alertLevel = "CRITICAL";
  }

  return {
    alert_level: alertLevel,

    congestion_expected:
      predictionSeverity.level !== "LOW",

    incident_detected:
      relevantIncidents.length > 0,

    prediction_analysis:
      predictionSeverity,

    incident_analysis:
      incidentSeverity,

    relevant_incident_count:
      relevantIncidents.length,

    relevant_incidents:
      relevantIncidents,
  };
};


module.exports = {
  buildTrafficAlert,
  findNearbyIncidents,
  findRelevantIncidents,
};
