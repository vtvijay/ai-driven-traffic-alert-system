const {
  getMLServiceHealth,
  getTrafficPrediction,
} = require("../services/ml.service");


const checkMLService = async (req, res) => {
  try {
    const mlHealth = await getMLServiceHealth();

    res.status(200).json({
      success: true,
      message: "ML service is connected",
      ml_service: mlHealth,
    });
  } catch (error) {
    console.error(
      "ML Service Error:",
      error.message
    );

    res.status(500).json({
      success: false,
      message: "Failed to connect to ML service",
      error: error.message,
    });
  }
};


const predictTraffic = async (req, res) => {
  try {
    const { features } = req.body;

    if (!features) {
      return res.status(400).json({
        success: false,
        message: "Traffic features are required",
      });
    }

    const prediction = await getTrafficPrediction(
      features
    );

    res.status(200).json({
      success: true,
      data: prediction,
    });

  } catch (error) {
    console.error(
      "ML Prediction Error:",
      error.message
    );

    res.status(500).json({
      success: false,
      message: "Traffic prediction failed",
      error: error.message,
    });
  }
};


module.exports = {
  checkMLService,
  predictTraffic,
};