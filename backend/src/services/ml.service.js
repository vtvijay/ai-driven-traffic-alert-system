const getMLServiceHealth = async () => {
  const mlServiceUrl = process.env.ML_SERVICE_URL;

  if (!mlServiceUrl) {
    throw new Error(
      "ML_SERVICE_URL is missing from environment variables"
    );
  }

  const response = await fetch(`${mlServiceUrl}/health`);

  if (!response.ok) {
    throw new Error(
      `ML service request failed: ${response.status} ${response.statusText}`
    );
  }

  return await response.json();
};


const getTrafficPrediction = async (features) => {
  const mlServiceUrl = process.env.ML_SERVICE_URL;

  if (!mlServiceUrl) {
    throw new Error(
      "ML_SERVICE_URL is missing from environment variables"
    );
  }

  const response = await fetch(`${mlServiceUrl}/predict`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      features,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      `ML prediction failed: ${JSON.stringify(data)}`
    );
  }

  return data;
};


const getRouteTrafficPrediction = async (
  stationIds,
  predictionTime
) => {
  const mlServiceUrl = process.env.ML_SERVICE_URL;

  if (!mlServiceUrl) {
    throw new Error(
      "ML_SERVICE_URL is missing from environment variables"
    );
  }

  const response = await fetch(
    `${mlServiceUrl}/predict-route-history`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        station_ids: stationIds,
        prediction_time: predictionTime,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      `Route ML prediction failed: ${JSON.stringify(data)}`
    );
  }

  return data;
};


module.exports = {
  getMLServiceHealth,
  getTrafficPrediction,
  getRouteTrafficPrediction,
};
