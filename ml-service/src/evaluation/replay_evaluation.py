import math
from typing import Optional


PREDICTION_HORIZONS = ["15min", "30min", "60min"]


def calculate_absolute_error(
    predicted: Optional[float],
    actual: Optional[float],
) -> Optional[float]:
    """
    Calculate absolute error between a predicted value
    and the corresponding actual observed value.
    """

    if predicted is None or actual is None:
        return None

    return round(
        abs(float(predicted) - float(actual)),
        2,
    )


def evaluate_station_prediction(
    predictions: dict,
    actuals: dict,
) -> dict:
    """
    Compare 15, 30, and 60 minute predictions against
    their corresponding future PeMS observations.
    """

    evaluation = {}

    for horizon in PREDICTION_HORIZONS:

        predicted = predictions.get(horizon)
        actual = actuals.get(horizon)

        absolute_error = calculate_absolute_error(
            predicted=predicted,
            actual=actual,
        )

        evaluation[horizon] = {
            "predicted": predicted,
            "actual": actual,
            "absolute_error": absolute_error,
        }

    return evaluation


def evaluate_station_predictions(
    station_predictions: list[dict],
) -> dict:
    """
    Calculate aggregate MAE and RMSE across multiple
    station predictions for each prediction horizon.
    """

    errors = {
        "15min": [],
        "30min": [],
        "60min": [],
    }

    for station in station_predictions:

        if station.get("status") != "predicted":
            continue

        evaluation = station.get("evaluation", {})

        for horizon in PREDICTION_HORIZONS:

            result = evaluation.get(horizon, {})

            predicted = result.get("predicted")
            actual = result.get("actual")

            if predicted is None or actual is None:
                continue

            error = (
                float(predicted)
                - float(actual)
            )

            errors[horizon].append(error)

    metrics = {}

    for horizon in PREDICTION_HORIZONS:

        horizon_errors = errors[horizon]

        if not horizon_errors:
            metrics[horizon] = {
                "sample_count": 0,
                "mae": None,
                "rmse": None,
            }
            continue

        absolute_errors = [
            abs(error)
            for error in horizon_errors
        ]

        squared_errors = [
            error ** 2
            for error in horizon_errors
        ]

        mae = (
            sum(absolute_errors)
            / len(absolute_errors)
        )

        rmse = math.sqrt(
            sum(squared_errors)
            / len(squared_errors)
        )

        metrics[horizon] = {
            "sample_count": len(horizon_errors),
            "mae": round(mae, 2),
            "rmse": round(rmse, 2),
        }

    return metrics