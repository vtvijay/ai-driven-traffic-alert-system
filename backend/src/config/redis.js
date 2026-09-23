const { createClient } = require("redis");


// ---------------------------------------------------------
// Redis configuration
// ---------------------------------------------------------
const REDIS_URL =
  process.env.REDIS_URL ||
  "redis://127.0.0.1:6379";


// ---------------------------------------------------------
// Create Redis client
// ---------------------------------------------------------
const redisClient =
  createClient({
    url: REDIS_URL,
  });


// ---------------------------------------------------------
// Redis event logging
// ---------------------------------------------------------
redisClient.on(
  "error",
  (error) => {
    console.error(
      "❌ Redis error:",
      error.message
    );
  }
);

redisClient.on(
  "connect",
  () => {
    console.log(
      "🔄 Connecting to Redis..."
    );
  }
);

redisClient.on(
  "ready",
  () => {
    console.log(
      "✅ Connected to Redis successfully!"
    );
  }
);

redisClient.on(
  "reconnecting",
  () => {
    console.log(
      "🔄 Reconnecting to Redis..."
    );
  }
);


// ---------------------------------------------------------
// Connect only if not already connected
// ---------------------------------------------------------
const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }

  return redisClient;
};


// ---------------------------------------------------------
// Graceful disconnect
// ---------------------------------------------------------
const disconnectRedis = async () => {
  if (redisClient.isOpen) {
    await redisClient.quit();
  }
};


// ---------------------------------------------------------
// Exports
// ---------------------------------------------------------
module.exports = {
  redisClient,
  connectRedis,
  disconnectRedis,
};