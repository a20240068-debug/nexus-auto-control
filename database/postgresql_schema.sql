-- =========================================================
-- Nexus Auto Control - Esquema PostgreSQL para Railway
-- =========================================================

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    role VARCHAR(80) NOT NULL,
    password_hash TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS vehicles (
    id VARCHAR(20) PRIMARY KEY,
    brand VARCHAR(80) NOT NULL,
    model VARCHAR(80) NOT NULL,
    version VARCHAR(120),
    year INTEGER NOT NULL,
    plate VARCHAR(20) NOT NULL UNIQUE,
    vin VARCHAR(50),
    engine_number VARCHAR(50),
    color_exterior VARCHAR(40),
    color_interior VARCHAR(40),
    transmission VARCHAR(30) NOT NULL,
    fuel VARCHAR(30),
    engine VARCHAR(30),
    cylinders INTEGER NOT NULL DEFAULT 0,
    doors INTEGER NOT NULL DEFAULT 4,
    body_type VARCHAR(30),
    traction VARCHAR(30),
    mileage INTEGER NOT NULL DEFAULT 0,
    passenger_capacity INTEGER NOT NULL DEFAULT 5,
    mechanical_status VARCHAR(40),
    aesthetic_status VARCHAR(40),
    legal_status VARCHAR(40),
    insurance_provider VARCHAR(80),
    insurance_expiry DATE,
    purchase_price NUMERIC(12,2) NOT NULL DEFAULT 0,
    reconditioning_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
    sale_price NUMERIC(12,2) NOT NULL DEFAULT 0,
    minimum_price NUMERIC(12,2) NOT NULL DEFAULT 0,
    estimated_margin NUMERIC(12,2) NOT NULL DEFAULT 0,
    branch VARCHAR(100),
    lot_location VARCHAR(80),
    condition_tag VARCHAR(60),
    status VARCHAR(50) NOT NULL,
    origin VARCHAR(80),
    previous_owners INTEGER NOT NULL DEFAULT 0,
    score INTEGER NOT NULL DEFAULT 0,
    entry_date DATE,
    registered_by VARCHAR(120),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS activities (
    id SERIAL PRIMARY KEY,
    type VARCHAR(60) NOT NULL,
    description TEXT NOT NULL,
    user_name VARCHAR(120) NOT NULL,
    vehicle_id VARCHAR(20),
    timestamp TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vehicles_brand ON vehicles (brand);
CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles (status);
CREATE INDEX IF NOT EXISTS idx_vehicles_entry_date ON vehicles (entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_activities_timestamp ON activities (timestamp DESC);
