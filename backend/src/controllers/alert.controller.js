const {
  getTrafficPrediction,
} = require("../services/ml.service");

const {
  getTrafficEvents,
} = require("../services/traffic511.service");

const {
  buildTrafficAlert,
  findNearbyIncidents,
} = require("../services/alert.service");


const evaluateTrafficAlert = async (
  req,
  res
) => {
  try {
    const { features } = req.body;

    if (!features) {
      return res.status(400).json({
        success: false,
        message:
          "Traffic features are required",
      });
    }

    if (!features.freeway) {
      return res.status(400).json({
        success: false,
        message:
          "Freeway information is required",
      });
    }

    if (!features.station_id) {
      return res.status(400).json({
        success: false,
        message:
          "PeMS station_id is required",
      });
    }

    // 1. Get ML predictions
    const predictionResponse =
      await getTrafficPrediction(features);

    const predictions =
      predictionResponse.predictions;

    // 2. Get live 511 incidents
    const incidents =
      await getTrafficEvents();

    // 3. Get PeMS station and find
    // incidents within 10 km
    const stationId =
      features.station_id;

    const nearbyResult =
      await findNearbyIncidents(
        incidents,
        stationId,
        10000
      );

        // 4. Combine ML predictions
    // with geographically nearby incidents
    const alert =
      buildTrafficAlert({
        predictions,
        incidents: nearbyResult.incidents,
        freeway: features.freeway,
        stationDirection: nearbyResult.station.direction,
      });

    // 5. Send final response
    return res.status(200).json({
  success: true,

  freeway: features.freeway,

  station: nearbyResult.station,

  geographic_analysis:
    nearbyResult.geographic_analysis,

  predictions,

  alert,
});

  } catch (error) {
    console.error(
      "Traffic Alert Error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to evaluate traffic alert",
      error: error.message,
    });
  }
};


module.exports = {
  evaluateTrafficAlert,
};