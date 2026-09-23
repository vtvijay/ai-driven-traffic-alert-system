const express = require("express");

const {
  searchLocation,
} = require("../controllers/location.controller");

const {
  requireAuth,
} = require("../middleware/auth.middleware");


const router = express.Router();


// ---------------------------------------------------------
// GET /api/locations/search?q=San Francisco
// ---------------------------------------------------------

router.get(
  "/search",
  requireAuth,
  searchLocation
);


module.exports = router;