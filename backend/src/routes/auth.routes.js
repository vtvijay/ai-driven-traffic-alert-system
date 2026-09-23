const express = require("express");

const {
  register,
  login,
  getCurrentUser,
} = require("../controllers/auth.controller");

const {
  requireAuth,
} = require("../middleware/auth.middleware");


const router = express.Router();


// ---------------------------------------------------------
// POST /api/auth/register
// ---------------------------------------------------------
router.post(
  "/register",
  register
);


// ---------------------------------------------------------
// POST /api/auth/login
// ---------------------------------------------------------
router.post(
  "/login",
  login
);


// ---------------------------------------------------------
// GET /api/auth/me
// ---------------------------------------------------------
router.get(
  "/me",
  requireAuth,
  getCurrentUser
);


module.exports = router;
