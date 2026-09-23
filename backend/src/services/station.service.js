const pool = require("../config/database");

const directionBearing = {
  N: 0,
  E: 90,
  S: 180,
  W: 270,
};

const angularDifference = (a, b) => {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
};

const findStationsNearRoute = async (
  geometry,
  bufferMeters = 500,
  directionTolerance = 60,
  allowedFreeways = []
) => {
  if (!geometry) {
    throw new Error("Route geometry is required");
  }

  const routeGeoJSON = JSON.stringify(geometry);

  const result = await pool.query(
    `
    WITH route AS (
      SELECT
        ST_SetSRID(
          ST_GeomFromGeoJSON($1),
          4326
        ) AS geom
    ),

    candidates AS (
      SELECT
        s.station_id,
        s.freeway,
        s.direction,
        s.station_name,

        ST_Y(s.location::geometry) AS latitude,
        ST_X(s.location::geometry) AS longitude,

        s.location,

        ST_Distance(
          s.location,
          route.geom::geography
        ) AS distance_meters,

        ST_LineLocatePoint(
          route.geom,
          s.location::geometry
        ) AS route_fraction

      FROM pems_stations s, route

      WHERE ST_DWithin(
        s.location,
        route.geom::geography,
        $2
      )
    )

    SELECT
      c.station_id,
      c.freeway,
      c.direction,
      c.station_name,
      c.latitude,
      c.longitude,
      c.distance_meters,
      c.route_fraction,

      degrees(
        ST_Azimuth(
          ST_LineInterpolatePoint(
            route.geom,
            GREATEST(c.route_fraction - 0.001, 0)
          )::geography,

          ST_LineInterpolatePoint(
            route.geom,
            LEAST(c.route_fraction + 0.001, 1)
          )::geography
        )
      ) AS route_bearing

    FROM candidates c, route

    ORDER BY
      c.route_fraction,
      c.distance_meters
    `,
    [routeGeoJSON, bufferMeters]
  );

  const candidateStations = result.rows.map((station) => {
    const routeBearing = Number(station.route_bearing);

    const stationDirection = String(
      station.direction || ""
    )
      .trim()
      .toUpperCase();

    const expectedBearing =
      directionBearing[stationDirection];

    let directionDifference = null;
    let directionMatches = false;

    if (
      Number.isFinite(routeBearing) &&
      expectedBearing !== undefined
    ) {
      directionDifference = angularDifference(
        routeBearing,
        expectedBearing
      );

      directionMatches =
        directionDifference <= directionTolerance;
    }

    return {
      station_id: Number(station.station_id),
      freeway: Number(station.freeway),
      direction: station.direction,
      station_name: station.station_name,

      latitude: Number(station.latitude),
      longitude: Number(station.longitude),

      distance_meters: Number(
        Number(station.distance_meters).toFixed(1)
      ),

      route_fraction: Number(
        Number(station.route_fraction).toFixed(6)
      ),

      route_bearing: Number.isFinite(routeBearing)
        ? Number(routeBearing.toFixed(1))
        : null,

      direction_difference:
        directionDifference !== null
          ? Number(directionDifference.toFixed(1))
          : null,

      direction_matches: directionMatches,
    };
  });

  const matchingStations = candidateStations.filter(
    (station) => {
      const directionOK =
        station.direction_matches;

      const freewayOK =
        allowedFreeways.length === 0 ||
        allowedFreeways.includes(station.freeway);

      return directionOK && freewayOK;
    }
  );

  return {
    candidate_count: candidateStations.length,
    matching_count: matchingStations.length,
    buffer_meters: bufferMeters,
    direction_tolerance_degrees: directionTolerance,
    allowed_freeways: allowedFreeways,
    stations: matchingStations,
  };
};

module.exports = {
  findStationsNearRoute,
};