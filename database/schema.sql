CREATE TABLE IF NOT EXISTS traffic_incidents (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  incident_type VARCHAR(50) NOT NULL,
  severity VARCHAR(20) NOT NULL,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  road_name VARCHAR(100),
  city VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS saved_locations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    location_name VARCHAR(100) NOT NULL,
    location GEOGRAPHY(Point, 4326) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS traffic_flow (
    id SERIAL PRIMARY KEY,
    road_name VARCHAR(100) NOT NULL,
    average_speed DECIMAL(5,2) NOT NULL,
    congestion_level VARCHAR(20) NOT NULL,
    location GEOGRAPHY(Point, 4326) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS predictions (
    id SERIAL PRIMARY KEY,
    road_name VARCHAR(100) NOT NULL,
    predicted_congestion_level VARCHAR(20) NOT NULL,
    predicted_average_speed DECIMAL(5,2) NOT NULL,
    prediction_for TIMESTAMP NOT NULL,
    location GEOGRAPHY(Point, 4326) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS alerts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    prediction_id INTEGER,
    incident_id INTEGER,
    message TEXT NOT NULL,
    alert_type VARCHAR(50) NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_alert_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_alert_prediction
        FOREIGN KEY (prediction_id)
        REFERENCES predictions(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_alert_incident
        FOREIGN KEY (incident_id)
        REFERENCES traffic_incidents(id)
        ON DELETE SET NULL
);
-- Indexes for faster location-based searches
CREATE INDEX IF NOT EXISTS idx_traffic_incidents_location
ON traffic_incidents
USING GIST (location);

CREATE INDEX IF NOT EXISTS idx_traffic_flow_location
ON traffic_flow
USING GIST (location);

CREATE INDEX IF NOT EXISTS idx_predictions_location
ON predictions
USING GIST (location);

CREATE INDEX IF NOT EXISTS idx_saved_locations_location
ON saved_locations
USING GIST (location);

-- Indexes for faster user-related searches
CREATE INDEX IF NOT EXISTS idx_saved_locations_user_id
ON saved_locations (user_id);

CREATE INDEX IF NOT EXISTS idx_alerts_user_id
ON alerts (user_id);

CREATE TABLE IF NOT EXISTS pems_stations (
    station_id INTEGER PRIMARY KEY,
    freeway INTEGER NOT NULL,
    direction VARCHAR(5) NOT NULL,
    station_name VARCHAR(255),
    location GEOGRAPHY(Point, 4326) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pems_stations_location
ON pems_stations
USING GIST (location);

INSERT INTO pems_stations (
    station_id,
    freeway,
    direction,
    station_name,
    location
)
VALUES (
    400000,
    101,
    'S',
    'SR-37 conn-s-diag',
    ST_SetSRID(
        ST_MakePoint(-122.547963, 38.081498),
        4326
    )::geography
)
ON CONFLICT (station_id) DO NOTHING;