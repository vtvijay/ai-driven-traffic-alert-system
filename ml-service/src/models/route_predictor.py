import pandas as pd

from data.traffic_repository import (
    get_station_history,
    get_station_future_actuals,
)
from features.traffic_features import build_traffic_features
from models.traffic_predictor import TrafficPredictor
from evaluation.replay_evaluation import evaluate_station_prediction


def predict_route_stations(
    station_ids: list[int],
    prediction_time: pd.Timestamp,
) -> list[dict]:

    predictor = TrafficPredictor()
    results = []

    for station_id in station_ids:

        history = get_station_history(
            station_id=station_id,
            prediction_time=prediction_time,
        )

        if len(history) < 13:
            results.append(
                {
                    "station_id": station_id,
                    "status": "skipped",
                    "reason": "Not enough traffic history",
                }
            )
            continue

        features = build_traffic_features(
            history=history,
            prediction_time=prediction_time,
        )

        predictions = predictor.predict(
            features
        )

        actuals = get_station_future_actuals(
            station_id=station_id,
            prediction_time=prediction_time,
        )

        evaluation = evaluate_station_prediction(
    predictions=predictions,
    actuals=actuals,
    
)

        results.append(
            {
                "station_id": station_id,
                "status": "predicted",
                "current_speed": round(
                    float(features["avg_speed"]),
                    2,
                ),
                "predictions": predictions,
                "actuals": actuals,
                "evaluation": evaluation,
            }
        )

    return results