import pyarrow.parquet as pq
import json

file_path = "data/processed/traffic_training_dataset.parquet"

required_features = [
    "avg_occupancy",
    "avg_occupancy_lag_15min",
    "avg_occupancy_lag_30min",
    "avg_occupancy_lag_5min",
    "avg_occupancy_lag_60min",
    "avg_occupancy_roll_mean_30min",
    "avg_occupancy_roll_mean_60min",
    "avg_occupancy_roll_std_30min",
    "avg_occupancy_roll_std_60min",
    "avg_speed",
    "avg_speed_lag_15min",
    "avg_speed_lag_30min",
    "avg_speed_lag_5min",
    "avg_speed_lag_60min",
    "avg_speed_roll_mean_30min",
    "avg_speed_roll_mean_60min",
    "avg_speed_roll_std_30min",
    "avg_speed_roll_std_60min",
    "day_of_week",
    "day_of_week_cos",
    "day_of_week_sin",
    "district",
    "freeway",
    "hour",
    "is_evening_peak",
    "is_morning_peak",
    "is_peak_hour",
    "is_weekend",
    "minute",
    "minutes_since_midnight",
    "month",
    "observed",
    "samples",
    "station_id",
    "station_length",
    "time_of_day_cos",
    "time_of_day_sin",
    "time_period",
    "time_slot_5min",
    "total_flow",
    "total_flow_lag_15min",
    "total_flow_lag_30min",
    "total_flow_lag_5min",
    "total_flow_lag_60min",
    "total_flow_roll_mean_30min",
    "total_flow_roll_mean_60min",
    "total_flow_roll_std_30min",
    "total_flow_roll_std_60min"
]

pf = pq.ParquetFile(file_path)

row = None

for batch in pf.iter_batches(batch_size=1000, columns=required_features):
    df_small = batch.to_pandas().dropna()

    if len(df_small) > 0:
        row = df_small.iloc[0]
        break

if row is None:
    raise RuntimeError("No complete row found.")

features = {}

for k, v in row.items():
    if hasattr(v, "item"):
        v = v.item()
    features[k] = v

print(json.dumps({"features": features}, indent=2))