const express = require("express");

const {
  checkMLService,
  predictTraffic,
} = require("../controllers/ml.controller");

const router = express.Router();

router.get("/health", checkMLService);

router.post("/predict", predictTraffic);

module.exports = router;