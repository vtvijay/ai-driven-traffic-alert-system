const axios = require("axios");

const {
  getCache,
  setCache,
  buildCacheKey,
} = require("./cache.service");


// ---------------------------------------------------------
// Geocoding configuration
// ---------------------------------------------------------

const GEOCODING_BASE_URL =
  process.env.GEOCODING_BASE_URL ||
  "https://nominatim.openstreetmap.org";


// Approximate San Francisco Bay Area bounding box.
//
// Format:
// west longitude, north latitude,
// east longitude, south latitude
//
// This keeps location results focused around the region
// supported by our PeMS District 4 traffic system.
// ---------------------------------------------------------

const BAY_AREA_VIEWBOX =
  "-123.20,38.90,-121.40,36.90";


// Cache geocoding searches for 24 hours.
//
// Location names and coordinates do not change frequently,
// so repeated searches should not call the external service
// unnecessarily.
// ---------------------------------------------------------

const LOCATION_CACHE_TTL_SECONDS =
  24 * 60 * 60;


// ---------------------------------------------------------
// Nominatim request throttling
//
// Public Nominatim usage is limited to a maximum of
// 1 request per second.
//
// We queue requests so our backend does not send multiple
// Nominatim requests at the same time.
// ---------------------------------------------------------

let requestQueue =
  Promise.resolve();

let lastRequestStartedAt =
  0;


const wait = (milliseconds) =>
  new Promise((resolve) =>
    setTimeout(
      resolve,
      milliseconds
    )
  );


const runRateLimitedRequest =
  (requestFunction) => {

    const queuedRequest =
      requestQueue.then(async () => {

        const now =
          Date.now();

        const elapsed =
          now -
          lastRequestStartedAt;

        const minimumInterval =
          1100;

        if (
          lastRequestStartedAt > 0 &&
          elapsed < minimumInterval
        ) {
          await wait(
            minimumInterval -
              elapsed
          );
        }

        lastRequestStartedAt =
          Date.now();

        return requestFunction();
      });


    requestQueue =
      queuedRequest.catch(() => {});


    return queuedRequest;
  };


// ---------------------------------------------------------
// Normalize Nominatim result
// ---------------------------------------------------------

const normalizeLocation = (
  location
) => {

  return {
    id:
      location.place_id,

    name:
      location.display_name,

    latitude:
      Number(location.lat),

    longitude:
      Number(location.lon),

    type:
      location.type || null,

    category:
      location.category || null,

    address:
      location.address || null,
  };
};


// ---------------------------------------------------------
// Search locations
// ---------------------------------------------------------

const searchLocations =
  async (query) => {

    const normalizedQuery =
      String(query || "")
        .trim();


    if (
      normalizedQuery.length < 2
    ) {
      return [];
    }


    // ---------------------------------------------
    // Redis cache
    // ---------------------------------------------

    const cacheKey =
      buildCacheKey(
        "location-search",
        [
          normalizedQuery,
        ]
      );


    const cachedResults =
      await getCache(
        cacheKey
      );


    if (cachedResults) {
      return cachedResults;
    }


    // ---------------------------------------------
    // External geocoding request
    // ---------------------------------------------

    const response =
      await runRateLimitedRequest(
        () =>
          axios.get(
            `${GEOCODING_BASE_URL}/search`,
            {
              params: {
                q:
                  normalizedQuery,

                format:
                  "jsonv2",

                addressdetails:
                  1,

                limit:
                  5,

                countrycodes:
                  "us",

                viewbox:
                  BAY_AREA_VIEWBOX,

                bounded:
                  1,
              },

              headers: {
                "User-Agent":
                  "AI-Driven-Traffic-Alert-System/1.0",

                Accept:
                  "application/json",
              },

              timeout:
                10000,
            }
          )
      );


    const locations =
      Array.isArray(
        response.data
      )
        ? response.data
            .map(
              normalizeLocation
            )
            .filter(
              (location) =>
                Number.isFinite(
                  location.latitude
                ) &&
                Number.isFinite(
                  location.longitude
                )
            )
        : [];


    // ---------------------------------------------
    // Save result in Redis
    // ---------------------------------------------

    await setCache(
      cacheKey,
      locations,
      LOCATION_CACHE_TTL_SECONDS
    );


    return locations;
  };


// ---------------------------------------------------------
// Exports
// ---------------------------------------------------------

module.exports = {
  searchLocations,
};