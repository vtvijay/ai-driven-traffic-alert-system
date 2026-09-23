import math

import pandas as pd


LAG_STEPS = {
    "5min": 1,
    "15min": 3,
    "30min": 6,
    "60min": 12,
}


def build_traffic_features(
    history: pd.DataFrame,
    prediction_time: pd.Timestamp,
) -> dict:

    if history.empty:
        raise ValueError(
            "No traffic history was provided."
        )

    history = history.copy()

    history["timestamp"] = pd.to_datetime(
        history["timestamp"]
    )

    history = history.sort_values(
        "timestamp"
    ).reset_index(drop=True)

    if len(history) < 13:
        raise ValueError(
            "At least 13 five-minute measurements "
            "are required to build 60-minute lag features."
        )

    latest = history.iloc[-1].copy()

    # --------------------------------------------------------
    # Basic time features
    # --------------------------------------------------------

    latest["hour"] = prediction_time.hour
    latest["minute"] = prediction_time.minute
    latest["day_of_week"] = prediction_time.dayofweek
    latest["month"] = prediction_time.month

    latest["is_weekend"] = int(
        prediction_time.dayofweek >= 5
    )

    latest["minutes_since_midnight"] = (
        prediction_time.hour * 60
        + prediction_time.minute
    )

    latest["time_slot_5min"] = (
        latest["minutes_since_midnight"] // 5
    )

    # --------------------------------------------------------
    # Peak-hour features
    # --------------------------------------------------------

    latest["is_morning_peak"] = int(
        6 <= prediction_time.hour <= 9
        and prediction_time.dayofweek < 5
    )

    latest["is_evening_peak"] = int(
        15 <= prediction_time.hour <= 18
        and prediction_time.dayofweek < 5
    )

    latest["is_peak_hour"] = int(
        latest["is_morning_peak"]
        or latest["is_evening_peak"]
    )

    # --------------------------------------------------------
    # Time-period feature
    # --------------------------------------------------------

    if 0 <= prediction_time.hour <= 5:
        latest["time_period"] = 0

    elif 6 <= prediction_time.hour <= 11:
        latest["time_period"] = 1

    elif 12 <= prediction_time.hour <= 17:
        latest["time_period"] = 2

    else:
        latest["time_period"] = 3

    # --------------------------------------------------------
    # Cyclical time features
    # --------------------------------------------------------

    latest["time_of_day_sin"] = math.sin(
        2
        * math.pi
        * latest["minutes_since_midnight"]
        / 1440
    )

    latest["time_of_day_cos"] = math.cos(
        2
        * math.pi
        * latest["minutes_since_midnight"]
        / 1440
    )

    latest["day_of_week_sin"] = math.sin(
        2
        * math.pi
        * latest["day_of_week"]
        / 7
    )

    latest["day_of_week_cos"] = math.cos(
        2
        * math.pi
        * latest["day_of_week"]
        / 7
    )

    # --------------------------------------------------------
    # Lag features
    # --------------------------------------------------------

    traffic_columns = [
        "avg_speed",
        "total_flow",
        "avg_occupancy",
    ]

    for column in traffic_columns:

        for label, steps in LAG_STEPS.items():

            latest[
                f"{column}_lag_{label}"
            ] = history[column].iloc[
                -1 - steps
            ]

    # --------------------------------------------------------
    # Rolling features
    #
    # IMPORTANT:
    # These windows INCLUDE the current row.
    # This matches the original training pipeline.
    # --------------------------------------------------------

    for column in traffic_columns:

        values_30min = history[
            column
        ].iloc[-6:]

        values_60min = history[
            column
        ].iloc[-12:]

        latest[
            f"{column}_roll_mean_30min"
        ] = values_30min.mean()

        latest[
            f"{column}_roll_mean_60min"
        ] = values_60min.mean()

        latest[
            f"{column}_roll_std_30min"
        ] = values_30min.std(
            ddof=0
        )

        latest[
            f"{column}_roll_std_60min"
        ] = values_60min.std(
            ddof=0
        )

    return latest.to_dict()
