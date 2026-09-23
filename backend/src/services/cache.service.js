const {
  redisClient,
  connectRedis,
} = require("../config/redis");


// ---------------------------------------------------------
// Default cache TTL
//
// 300 seconds = 5 minutes
// ---------------------------------------------------------
const DEFAULT_TTL_SECONDS = 300;


// ---------------------------------------------------------
// Make sure Redis is connected
// ---------------------------------------------------------
const ensureRedisConnection = async () => {
  if (!redisClient.isOpen) {
    await connectRedis();
  }

  return redisClient;
};


// ---------------------------------------------------------
// Get cached value
// ---------------------------------------------------------
const getCache = async (key) => {
  try {
    const client =
      await ensureRedisConnection();

    const value =
      await client.get(key);

    if (value === null) {
      return null;
    }

    return JSON.parse(value);
  } catch (error) {
    console.error(
      "❌ Redis GET error:",
      error.message
    );

    // Cache failure should not break
    // the main application flow.
    return null;
  }
};


// ---------------------------------------------------------
// Save value in cache
// ---------------------------------------------------------
const setCache = async (
  key,
  value,
  ttlSeconds =
    DEFAULT_TTL_SECONDS
) => {
  try {
    const client =
      await ensureRedisConnection();

    const serializedValue =
      JSON.stringify(value);

    await client.set(
      key,
      serializedValue,
      {
        EX:
          ttlSeconds,
      }
    );

    return true;
  } catch (error) {
    console.error(
      "❌ Redis SET error:",
      error.message
    );

    return false;
  }
};


// ---------------------------------------------------------
// Delete one cache key
// ---------------------------------------------------------
const deleteCache = async (
  key
) => {
  try {
    const client =
      await ensureRedisConnection();

    await client.del(
      key
    );

    return true;
  } catch (error) {
    console.error(
      "❌ Redis DELETE error:",
      error.message
    );

    return false;
  }
};


// ---------------------------------------------------------
// Build a predictable cache key
// ---------------------------------------------------------
const buildCacheKey = (
  prefix,
  parts = []
) => {
  const normalizedParts =
    parts.map(
      (part) =>
        String(part)
          .trim()
          .toLowerCase()
          .replace(
            /\s+/g,
            "_"
          )
    );

  return [
    prefix,
    ...normalizedParts,
  ].join(":");
};


// ---------------------------------------------------------
// Exports
// ---------------------------------------------------------
module.exports = {
  getCache,
  setCache,
  deleteCache,
  buildCacheKey,
  DEFAULT_TTL_SECONDS,
};