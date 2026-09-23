const express = require("express");
const cors = require("cors");
const alertRoutes =
  require("./routes/alert.routes");

require("./config/database");

const healthRoutes = require("./routes/health.routes");
const trafficRoutes = require("./routes/traffic.routes");
const mlRoutes = require("./routes/ml.routes");
const routingRoutes = require("./routes/routing.routes");
const authRoutes = require("./routes/auth.routes");
const locationRoutes = require("./routes/location.routes");
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/health", healthRoutes);
app.use("/api/traffic", trafficRoutes);
app.use("/api/ml", mlRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/routing", routingRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/locations", locationRoutes);

module.exports = app;

