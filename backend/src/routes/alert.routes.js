const express = require("express");

const {
  evaluateTrafficAlert,
} = require("../controllers/alert.controller");

const router = express.Router();

router.post(
  "/evaluate",
  evaluateTrafficAlert
);

module.exports = router;