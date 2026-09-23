const express = require("express");

const {
  getDrivingRoute,
} = require("../controllers/routing.controller");

const {
  requireAuth,
} = require("../middleware/auth.middleware");


const router = express.Router();


// ---------------------------------------------------------
// Protected route intelligence endpoint
// ---------------------------------------------------------
router.post(
  "/route",
  requireAuth,
  getDrivingRoute
);


module.exports = router;
