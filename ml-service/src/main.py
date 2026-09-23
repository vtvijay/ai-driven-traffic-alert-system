from contextlib import asynccontextmanager
from pathlib import Path
from typing import Dict

import pandas as pd

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from xgboost import XGBRegressor


# ------------------------------------------------------------
# Paths
# ------------------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"

MODEL_PATHS = {
    "15min": MODELS_DIR / "xgboost_15min.json",
    "30min": MODELS_DIR / "xgboost_30min.json",
    "60min": MODELS_DIR / "xgboost_tuned.json",
}


# ------------------------------------------------------------
# Model storage
# ------------------------------------------------------------

models = {}

# Each model gets its OWN feature list
model_features = {}

# Union of every feature required by any model
required_features = []


# ------------------------------------------------------------
# Request schema
# ------------------------------------------------------------

class PredictionRequest(BaseModel):
    features: Dict[str, float]


# ------------------------------------------------------------
# Application lifespan
# ------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):

    global required_features

    print("\nLoading traffic prediction models...")

    all_features = set()

    for horizon, model_path in MODEL_PATHS.items():

        if not model_path.exists():
            raise FileNotFoundError(
                f"Model not found: {model_path}"
            )

        model = XGBRegressor()
        model.load_model(model_path)

        features = (
            model
            .get_booster()
            .feature_names
        )

        if features is None:
            raise RuntimeError(
                f"Could not read features for {horizon} model."
            )

        models[horizon] = model
        model_features[horizon] = features

        all_features.update(features)

        print(
            f"✅ {horizon} model loaded: "
            f"{model_path.name}"
        )

        print(
            f"   Feature count: {len(features)}"
        )

    required_features = sorted(all_features)

    print(
        f"\n✅ Total unique API features required: "
        f"{len(required_features)}"
    )

    print(
        "✅ All traffic prediction models loaded!\n"
    )

    yield

    models.clear()
    model_features.clear()

    print(
        "\nTraffic prediction models unloaded."
    )


# ------------------------------------------------------------
# FastAPI application
# ------------------------------------------------------------

app = FastAPI(
    title="AI Traffic Alert ML Service",
    description="Machine learning API for traffic speed prediction",
    version="1.0.0",
    lifespan=lifespan
)


# ------------------------------------------------------------
# Basic routes
# ------------------------------------------------------------

@app.get("/")
def root():

    return {
        "message": "AI Traffic Alert ML Service is running"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy",
        "models_loaded": list(models.keys()),
        "model_count": len(models)
    }


@app.get("/model-info")
def model_info():

    return {
        "models": {
            horizon: {
                "feature_count": len(features),
                "features": features
            }
            for horizon, features
            in model_features.items()
        },
        "total_unique_features": len(required_features),
        "required_api_features": required_features
    }


# ------------------------------------------------------------
# Helper function
# ------------------------------------------------------------

def prepare_model_input(
    received_features: Dict[str, float],
    horizon: str
):

    features = model_features[horizon]

    missing = [
        feature
        for feature in features
        if feature not in received_features
    ]

    if missing:

        raise HTTPException(
            status_code=400,
            detail={
                "message": (
                    f"Missing features required "
                    f"for {horizon} prediction."
                ),
                "missing_features": missing
            }
        )

    # Preserve EXACT feature order used during training
    ordered = {
        feature: received_features[feature]
        for feature in features
    }

    return pd.DataFrame(
        [ordered],
        columns=features
    )


# ------------------------------------------------------------
# Prediction route
# ------------------------------------------------------------

@app.post("/predict")
def predict(request: PredictionRequest):

    received_features = request.features

    try:

        # Prepare different input dataframe
        # for each trained model
        input_15m = prepare_model_input(
            received_features,
            "15min"
        )

        input_30m = prepare_model_input(
            received_features,
            "30min"
        )

        input_60m = prepare_model_input(
            received_features,
            "60min"
        )

        # Predictions
        prediction_15m = float(
            models["15min"]
            .predict(input_15m)[0]
        )

        prediction_30m = float(
            models["30min"]
            .predict(input_30m)[0]
        )

        prediction_60m = float(
            models["60min"]
            .predict(input_60m)[0]
        )

    except HTTPException:
        raise

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}"
        )

    return {
        "predictions": {
            "15_minutes": {
                "predicted_speed_mph": round(
                    prediction_15m,
                    2
                )
            },
            "30_minutes": {
                "predicted_speed_mph": round(
                    prediction_30m,
                    2
                )
            },
            "60_minutes": {
                "predicted_speed_mph": round(
                    prediction_60m,
                    2
                )
            }
        }
    }
class RouteHistoryPredictionRequest(BaseModel):
    station_ids: list[int]
    prediction_time: str


@app.post("/predict-route-history")
def predict_route_history(
    request: RouteHistoryPredictionRequest,
):
    from models.route_predictor import (
        predict_route_stations,
    )
    from evaluation.traffic_intelligence import (
        analyze_route_congestion,
    )

    try:
        prediction_time = pd.Timestamp(
            request.prediction_time
        )

        station_predictions = (
            predict_route_stations(
                station_ids=request.station_ids,
                prediction_time=prediction_time,
            )
        )

        congestion_analysis = (
            analyze_route_congestion(
                station_predictions
            )
        )

        return {
            "prediction_time":
                str(prediction_time),

            "station_count":
                len(station_predictions),

            "station_predictions":
                station_predictions,

            "congestion_analysis":
                congestion_analysis,
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=(
                "Route prediction failed: "
                + str(error)
            ),
        )
