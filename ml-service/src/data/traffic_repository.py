from pathlib import Path
import os

import pandas as pd
import psycopg2
from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parents[3]
BACKEND_ENV = BASE_DIR / "backend" / ".env"

load_dotenv(BACKEND_ENV)


def get_station_history(
    station_id: int,
    prediction_time: pd.Timestamp,
    minutes: int = 60,
) -> pd.DataFrame:

    conn = psycopg2.connect(
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
    )

    query = """
        SELECT
            timestamp,
            station_id,
            district,
            freeway,
            station_length,
            samples,
            observed,
            total_flow,
            avg_occupancy,
            avg_speed
        FROM pems_traffic_history
        WHERE station_id = %s
          AND timestamp BETWEEN %s AND %s
        ORDER BY timestamp;
    """

    start_time = (
        prediction_time
        - pd.Timedelta(minutes=minutes)
    )

    try:
        df = pd.read_sql_query(
            query,
            conn,
            params=(
                station_id,
                start_time,
                prediction_time,
            ),
        )
    finally:
        conn.close()

    df["timestamp"] = pd.to_datetime(
        df["timestamp"]
    )

    return df.sort_values(
        "timestamp"
    ).reset_index(drop=True)


def get_station_future_actuals(
    station_id: int,
    prediction_time: pd.Timestamp,
) -> dict:

    conn = psycopg2.connect(
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
    )

    target_times = {
        "15min": prediction_time + pd.Timedelta(minutes=15),
        "30min": prediction_time + pd.Timedelta(minutes=30),
        "60min": prediction_time + pd.Timedelta(minutes=60),
    }

    query = """
        SELECT
            timestamp,
            avg_speed
        FROM pems_traffic_history
        WHERE station_id = %s
          AND timestamp IN (%s, %s, %s)
        ORDER BY timestamp;
    """

    try:
        df = pd.read_sql_query(
            query,
            conn,
            params=(
                station_id,
                target_times["15min"],
                target_times["30min"],
                target_times["60min"],
            ),
        )
    finally:
        conn.close()

    if df.empty:
        return {
            "15min": None,
            "30min": None,
            "60min": None,
        }

    df["timestamp"] = pd.to_datetime(
        df["timestamp"]
    )

    actuals = {}

    for horizon, target_time in target_times.items():

        match = df[
            df["timestamp"] == pd.Timestamp(target_time)
        ]

        if match.empty:
            actuals[horizon] = None
        else:
            actuals[horizon] = round(
                float(match.iloc[0]["avg_speed"]),
                2,
            )

    return actuals