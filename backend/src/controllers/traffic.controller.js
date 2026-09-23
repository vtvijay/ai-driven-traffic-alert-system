const {
  getTrafficEvents,
} = require("../services/traffic511.service");

const getLiveIncidents = async (req, res) => {
  try {
    const events = await getTrafficEvents();

    res.status(200).json({
      success: true,
      data: events,
    });
  } catch (error) {
    console.error("511 Traffic API Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch live traffic incidents",
      error: error.message,
    });
  }
};

module.exports = {
  getLiveIncidents,
};