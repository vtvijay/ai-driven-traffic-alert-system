// ---------------------------------------------------------
// OSRM Routing Service
//
// Supports:
// - single-route requests
// - alternative-route requests
// - up to a configurable number of candidate routes
//
// Project recommendation:
// Maximum 3 candidate routes for traffic analysis.
// ---------------------------------------------------------


const DEFAULT_MAX_ROUTES = 3;


// ---------------------------------------------------------
// Get route(s) from OSRM
//
// alternativeOption:
// false → only primary route
// true  → up to DEFAULT_MAX_ROUTES routes
// number → up to that many routes
//
// Examples:
//
// getRoute(..., false)
// → 1 route
//
// getRoute(..., true)
// → up to 3 routes
//
// getRoute(..., 3)
// → up to 3 routes
// ---------------------------------------------------------
const getRoute = async (
  originLat,
  originLon,
  destLat,
  destLon,
  alternativeOption = false
) => {
  const osrmServiceUrl =
    process.env.OSRM_SERVICE_URL;

  if (!osrmServiceUrl) {
    throw new Error(
      "OSRM_SERVICE_URL is missing from environment variables"
    );
  }


  // -------------------------------------------------------
  // Determine how many total routes we want.
  // -------------------------------------------------------

  let maxRoutes = 1;


  if (alternativeOption === true) {
    maxRoutes =
      DEFAULT_MAX_ROUTES;
  }


  else if (
    Number.isInteger(
      alternativeOption
    ) &&
    alternativeOption > 1
  ) {
    maxRoutes =
      alternativeOption;
  }


  // Safety limit.
  //
  // Our final application is intentionally designed
  // to compare a maximum of 3 routes.
  maxRoutes = Math.min(
    maxRoutes,
    DEFAULT_MAX_ROUTES
  );


  const coordinates =
    `${originLon},${originLat};` +
    `${destLon},${destLat}`;


  // -------------------------------------------------------
  // OSRM's numeric alternatives value represents
  // alternative routes in addition to the primary route.
  //
  // Example:
  // maxRoutes = 3
  // request 2 alternatives
  // → primary + up to 2 alternatives
  //
  // We still slice the returned array below because OSRM
  // may return a different number depending on the network.
  // -------------------------------------------------------

  const alternatives =
    maxRoutes > 1
      ? String(maxRoutes - 1)
      : "false";


  const url =
    `${osrmServiceUrl}` +
    `/route/v1/driving/${coordinates}` +
    `?overview=full` +
    `&geometries=geojson` +
    `&steps=true` +
    `&alternatives=${alternatives}`;


  const response =
    await fetch(url);


  const data =
    await response.json();


  if (
    !response.ok ||
    data.code !== "Ok"
  ) {
    throw new Error(
      `OSRM routing failed: ${JSON.stringify(data)}`
    );
  }


  // -------------------------------------------------------
  // Always enforce our own route limit.
  // -------------------------------------------------------

  const routes =
    Array.isArray(data.routes)
      ? data.routes.slice(
          0,
          maxRoutes
        )
      : [];


  return {
    ...data,
    routes,
  };
};


// ---------------------------------------------------------
// Extract freeway numbers from one OSRM route
//
// Example refs:
//
// "US 101"
// "I 280"
// "CA 87"
//
// → [101, 280, 87]
// ---------------------------------------------------------
const extractFreewaysFromRoute = (
  route
) => {
  const freeways =
    new Set();


  const legs =
    route?.legs || [];


  for (const leg of legs) {
    const steps =
      leg.steps || [];


    for (const step of steps) {
      if (!step.ref) {
        continue;
      }


      const matches =
        String(
          step.ref
        ).match(/\d+/g);


      if (!matches) {
        continue;
      }


      for (const value of matches) {
        freeways.add(
          Number(value)
        );
      }
    }
  }


  return [
    ...freeways,
  ];
};


// ---------------------------------------------------------
// Extract all freeway numbers used by all returned routes
// ---------------------------------------------------------
const extractRouteFreeways = (
  routeData
) => {
  const freeways =
    new Set();


  const routes =
    routeData?.routes || [];


  for (const route of routes) {
    const routeFreeways =
      extractFreewaysFromRoute(
        route
      );


    for (
      const freeway
      of routeFreeways
    ) {
      freeways.add(
        freeway
      );
    }
  }


  return [
    ...freeways,
  ];
};


// ---------------------------------------------------------
// Exports
// ---------------------------------------------------------
module.exports = {
  getRoute,
  extractRouteFreeways,
  extractFreewaysFromRoute,
};