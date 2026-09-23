const express = require("express");

const router = express.Router();

router.get("/", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Traffic Alert System Backend is running",
    version: "1.0.0",
  });
});

module.exports = router;