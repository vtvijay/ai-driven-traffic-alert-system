const {
  searchLocations,
} = require("../services/location.service");


// ---------------------------------------------------------
// Search locations
// ---------------------------------------------------------

const searchLocation = async (
  req,
  res
) => {
  try {

    // Get the search text from:
    // /api/locations/search?q=San Francisco
    const query =
      String(
        req.query.q || ""
      ).trim();


    // ---------------------------------------------
    // Validate search query
    // ---------------------------------------------

    if (!query) {
      return res.status(400).json({
        success: false,
        message:
          "Location search query is required",
      });
    }


    if (query.length < 2) {
      return res.status(400).json({
        success: false,
        message:
          "Location search query must contain at least 2 characters",
      });
    }


    // ---------------------------------------------
    // Search using location service
    // ---------------------------------------------

    const locations =
      await searchLocations(
        query
      );


    // ---------------------------------------------
    // Return clean response to frontend
    // ---------------------------------------------

    return res.status(200).json({
      success: true,
      query,
      count:
        locations.length,
      locations,
    });

  } catch (error) {

    console.error(
      "Location Search Error:",
      error.message
    );


    return res.status(500).json({
      success: false,
      message:
        "Unable to search locations",
    });
  }
};


module.exports = {
  searchLocation,
};