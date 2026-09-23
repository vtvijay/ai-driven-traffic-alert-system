const turf = require("@turf/turf");


const getTrafficEvents = async () => {
  const apiKey = process.env["511_API_KEY"];

  if (!apiKey) {
    throw new Error(
      "511_API_KEY is missing from environment variables"
    );
  }

  const url = new URL(
    "https://api.511.org/traffic/events"
  );

  url.searchParams.set(
    "api_key",
    apiKey
  );

  url.searchParams.set(
    "format",
    "json"
  );

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `511 API request failed: ${response.status} ${response.statusText}`
    );
  }

  const data = await response.json();

  const events = data.events || [];

  const cleanedEvents = events.map((event) => {
    const road =
      event.roads?.[0] || {};

    const area =
      event.areas?.[0] || {};

    const coordinates =
      event.geography?.coordinates || [];

    return {
      id: event.id,
      status: event.status,
      headline: event.headline,

      type: event.event_type,

      subtype:
        event.event_subtypes?.[0] ||
        null,

      severity:
        event.severity,

      area:
        area.name || null,

      road:
        road.name || null,

      direction:
        road.direction || null,

      from:
        road.from || null,

      to:
        road.to || null,

      road_state:
        road.state || null,

      lane_type:
        road["+lane_type"] || null,

      lane_status:
        road["+lane_status"] || null,

      advisory:
        road["+road_advisory"] || null,

      longitude:
        coordinates[0] ?? null,

      latitude:
        coordinates[1] ?? null,

      created:
        event.created,

      updated:
        event.updated,
    };
  });

  return cleanedEvents;
};


const normalizeDirection = (direction) => {
  if (!direction) {
    return null;
  }

  const value =
    String(direction).toLowerCase();

  if (
    value.includes("northbound") &&
    value.includes("southbound")
  ) {
    return "both";
  }

  if (
    value.includes("eastbound") &&
    value.includes("westbound")
  ) {
    return "both";
  }

  if (value.includes("northbound")) {
    return "north";
  }

  if (value.includes("southbound")) {
    return "south";
  }

  if (value.includes("eastbound")) {
    return "east";
  }

  if (value.includes("westbound")) {
    return "west";
  }

  return null;
};


const bearingToDirection = (bearing) => {
  const normalized =
    (bearing + 360) % 360;

  if (
    normalized >= 315 ||
    normalized < 45
  ) {
    return "north";
  }

  if (
    normalized >= 45 &&
    normalized < 135
  ) {
    return "east";
  }

  if (
    normalized >= 135 &&
    normalized < 225
  ) {
    return "south";
  }

  return "west";
};


const getLocalRouteDirection = (
  routeLine,
  eventPoint
) => {
  const nearest =
    turf.nearestPointOnLine(
      routeLine,
      eventPoint,
      {
        units: "kilometers",
      }
    );

  const locationKm =
    nearest.properties.location;

  const routeLengthKm =
    turf.length(
      routeLine,
      {
        units: "kilometers",
      }
    );

  const sampleDistanceKm = 0.05;

  const beforeDistance =
    Math.max(
      0,
      locationKm - sampleDistanceKm
    );

  const afterDistance =
    Math.min(
      routeLengthKm,
      locationKm + sampleDistanceKm
    );

  const beforePoint =
    turf.along(
      routeLine,
      beforeDistance,
      {
        units: "kilometers",
      }
    );

  const afterPoint =
    turf.along(
      routeLine,
      afterDistance,
      {
        units: "kilometers",
      }
    );

  const bearing =
    turf.bearing(
      beforePoint,
      afterPoint
    );

  return {
    bearing,
    direction:
      bearingToDirection(bearing),
  };
};


const matchEventsToRoute = (
  routeGeometry,
  events,
  maxDistanceMeters = 500
) => {
  if (
    !routeGeometry ||
    routeGeometry.type !== "LineString"
  ) {
    throw new Error(
      "Invalid route geometry"
    );
  }

  const routeLine =
    turf.lineString(
      routeGeometry.coordinates
    );

  const matchedEvents = [];

  for (const event of events) {
    if (
      event.longitude == null ||
      event.latitude == null
    ) {
      continue;
    }

    const eventPoint =
      turf.point([
        event.longitude,
        event.latitude,
      ]);

    const distanceKm =
      turf.pointToLineDistance(
        eventPoint,
        routeLine,
        {
          units: "kilometers",
        }
      );

    const distanceMeters =
      distanceKm * 1000;

    if (
      distanceMeters >
      maxDistanceMeters
    ) {
      continue;
    }

    const localRoute =
      getLocalRouteDirection(
        routeLine,
        eventPoint
      );

    const eventDirection =
      normalizeDirection(
        event.direction
      );

    const directionMatches =
      !eventDirection ||
      eventDirection === "both" ||
      eventDirection ===
        localRoute.direction;

    if (!directionMatches) {
      continue;
    }

    matchedEvents.push({
      ...event,

      distance_to_route_m:
        Math.round(
          distanceMeters
        ),

      route_bearing:
        Math.round(
          localRoute.bearing
        ),

      route_direction:
        localRoute.direction,

      direction_match: true,
    });
  }

  matchedEvents.sort(
    (a, b) =>
      a.distance_to_route_m -
      b.distance_to_route_m
  );

  return matchedEvents;
};


const getRouteTrafficEvents = async (
  routeGeometry,
  maxDistanceMeters = 500
) => {
  const events =
    await getTrafficEvents();

  return matchEventsToRoute(
    routeGeometry,
    events,
    maxDistanceMeters
  );
};


module.exports = {
  getTrafficEvents,
  matchEventsToRoute,
  getRouteTrafficEvents,
};