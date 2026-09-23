const express = require("express");

const {
  getLiveIncidents,
} = require("../controllers/traffic.controller");

const router = express.Router();

router.get("/incidents", getLiveIncidents);

module.exports = router;