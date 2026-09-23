from pathlib import Path

import pandas as pd
from xgboost import XGBRegressor


BASE_DIR = Path(__file__).resolve().parents[2]
MODELS_DIR = BASE_DIR / "models"


MODEL_PATHS = {
    "15min": MODELS_DIR / "xgboost_15min.json",
    "30min": MODELS_DIR / "xgboost_30min.json",
    "60min": MODELS_DIR / "xgboost_tuned.json",
}


class TrafficPredictor:
    def __init__(self):
        self.models = {}
        self.model_features = {}

        self._load_models()

    def _load_models(self):
        for horizon, model_path in MODEL_PATHS.items():

            if not model_path.exists():
                raise FileNotFoundError(
                    f"Model not found: {model_path}"
                )

            model = XGBRegressor()
            model.load_model(model_path)

            features = model.get_booster().feature_names

            if features is None:
                raise RuntimeError(
                    f"Could not read model features for {horizon}."
                )

            self.models[horizon] = model
            self.model_features[horizon] = features

    def _prepare_input(
        self,
        features: dict,
        horizon: str,
    ) -> pd.DataFrame:

        required = self.model_features[horizon]

        missing = [
            feature
            for feature in required
            if feature not in features
        ]

        if missing:
            raise ValueError(
                f"Missing features for {horizon}: {missing}"
            )

        ordered = {
            feature: features[feature]
            for feature in required
        }

        return pd.DataFrame(
            [ordered],
            columns=required,
        )

    def predict(self, features: dict) -> dict:

        predictions = {}

        for horizon in [
            "15min",
            "30min",
            "60min",
        ]:

            model_input = self._prepare_input(
                features,
                horizon,
            )

            prediction = float(
                self.models[horizon].predict(
                    model_input
                )[0]
            )

            predictions[horizon] = round(
                prediction,
                2,
            )

        return predictions
