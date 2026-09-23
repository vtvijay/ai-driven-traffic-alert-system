CONGESTION_LEVELS = {
    "free_flow": 0,
    "normal": 1,
    "moderate": 2,
    "congested": 3,
    "heavy": 4,
}

PREDICTION_HORIZONS = [
    "15min",
    "30min",
    "60min",
]


def classify_congestion(speed: float) -> str:
    """
    Classify traffic condition from average speed.

    These thresholds currently extend the project's
    existing speed-based congestion rules.

    They can later be calibrated against the PeMS
    traffic distribution if needed.
    """

    if speed >= 60:
        return "free_flow"

    if speed >= 50:
        return "normal"

    if speed >= 35:
        return "moderate"

    if speed >= 20:
        return "congested"

    return "heavy"


def analyze_route_congestion(
    station_predictions: list[dict],
) -> dict:

    analyzed_stations = []

    # ----------------------------------------
    # 1. Analyze every predicted PeMS station
    # ----------------------------------------

    for station in station_predictions:

        if station.get("status") != "predicted":
            continue

        predictions = station["predictions"]

        current_speed = station["current_speed"]

        current_congestion = classify_congestion(
            current_speed
        )

        predicted_congestion = {
            horizon: classify_congestion(
                predictions[horizon]
            )
            for horizon in PREDICTION_HORIZONS
        }

        analyzed_stations.append(
            {
                "station_id": station["station_id"],
                "current_speed": current_speed,
                "current_congestion":
                    current_congestion,
                "predictions": predictions,
                "predicted_congestion":
                    predicted_congestion,
            }
        )

    # ----------------------------------------
    # 2. Handle route with no predictions
    # ----------------------------------------

    if not analyzed_stations:
        return {
            "overall_congestion": "unknown",
            "worst_predicted_congestion": "unknown",
            "worst_station": None,
            "route_summary": None,
            "stations": [],
        }

    # ----------------------------------------
    # 3. Calculate route-level current speed
    # ----------------------------------------

    route_current_speed = round(
        sum(
            station["current_speed"]
            for station in analyzed_stations
        )
        / len(analyzed_stations),
        2,
    )

    route_current_congestion = (
        classify_congestion(
            route_current_speed
        )
    )

    # ----------------------------------------
    # 4. Calculate route-level predictions
    # ----------------------------------------

    route_predictions = {
        horizon: round(
            sum(
                station["predictions"][horizon]
                for station in analyzed_stations
            )
            / len(analyzed_stations),
            2,
        )
        for horizon in PREDICTION_HORIZONS
    }

    route_predicted_congestion = {
        horizon: classify_congestion(speed)
        for horizon, speed
        in route_predictions.items()
    }

    # ----------------------------------------
    # 5. Detect worst predicted hotspot
    # ----------------------------------------

    def station_worst_level(station):
        return max(
            CONGESTION_LEVELS[level]
            for level in station[
                "predicted_congestion"
            ].values()
        )

    worst_station = max(
        analyzed_stations,
        key=station_worst_level,
    )

    worst_predicted_congestion = max(
        (
            level
            for station in analyzed_stations
            for level in station[
                "predicted_congestion"
            ].values()
        ),
        key=lambda level:
            CONGESTION_LEVELS[level],
    )

    # ----------------------------------------
    # 6. Build clean route summary
    # ----------------------------------------

    route_summary = {
        "station_count":
            len(analyzed_stations),

        "current_speed":
            route_current_speed,

        "current_congestion":
            route_current_congestion,

        "predictions":
            route_predictions,

        "predicted_congestion":
            route_predicted_congestion,
    }

    # ----------------------------------------
    # 7. Final traffic intelligence response
    # ----------------------------------------

    return {
        # Kept for backward compatibility.
        # It represents the worst predicted
        # congestion anywhere along the route.
        "overall_congestion":
            worst_predicted_congestion,

        "worst_predicted_congestion":
            worst_predicted_congestion,

        "worst_station":
            worst_station["station_id"],

        "route_summary":
            route_summary,

        "stations":
            analyzed_stations,
    }