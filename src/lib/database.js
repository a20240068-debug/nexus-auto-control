const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { DATABASE_URL, DATABASE_SSL, PROJECT_ROOT, DATA_DIR } = require('../config/env');

let pool = null;
let initializationPromise = null;

function isDatabaseEnabled() {
  return Boolean(DATABASE_URL);
}

function getPool() {
  if (!isDatabaseEnabled()) {
    return null;
  }

  if (!pool) {
    pool = new Pool({
      connectionString: DATABASE_URL,
      ssl: DATABASE_SSL ? { rejectUnauthorized: false } : undefined
    });
  }

  return pool;
}

async function query(text, params = []) {
  const currentPool = getPool();
  if (!currentPool) {
    throw new Error('DATABASE_URL no configurada.');
  }

  return currentPool.query(text, params);
}

function readSeedCollection(fileName) {
  const filePath = path.join(DATA_DIR, fileName);
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function nullableText(value) {
  const normalized = String(value ?? '').trim();
  return normalized ? normalized : null;
}

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

async function seedUsers(client) {
  const { rows } = await client.query('SELECT COUNT(*)::int AS total FROM users');
  if (rows[0].total > 0) {
    return;
  }

  const users = readSeedCollection('users.json');
  for (const user of users) {
    await client.query(`
      INSERT INTO users (id, username, name, role, password_hash, is_active, last_login_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (username) DO NOTHING
    `, [
      toNumber(user.id),
      user.username,
      user.name,
      user.role,
      user.passwordHash,
      Boolean(user.isActive),
      nullableText(user.lastLoginAt)
    ]);
  }

  await client.query(`
    SELECT setval(
      pg_get_serial_sequence('users', 'id'),
      COALESCE((SELECT MAX(id) FROM users), 1),
      true
    )
  `);
}

async function seedVehicles(client) {
  const { rows } = await client.query('SELECT COUNT(*)::int AS total FROM vehicles');
  if (rows[0].total > 0) {
    return;
  }

  const vehicles = readSeedCollection('vehicles.json');
  for (const vehicle of vehicles) {
    await client.query(`
      INSERT INTO vehicles (
        id, brand, model, version, year, plate, vin, engine_number, color_exterior,
        color_interior, transmission, fuel, engine, cylinders, doors, body_type,
        traction, mileage, passenger_capacity, mechanical_status, aesthetic_status,
        legal_status, insurance_provider, insurance_expiry, purchase_price,
        reconditioning_cost, sale_price, minimum_price, estimated_margin, branch,
        lot_location, condition_tag, status, origin, previous_owners, score,
        entry_date, registered_by, notes
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14, $15, $16,
        $17, $18, $19, $20, $21, $22, $23, $24, $25,
        $26, $27, $28, $29, $30, $31, $32, $33, $34,
        $35, $36, $37, $38, $39
      )
      ON CONFLICT (id) DO NOTHING
    `, [
      vehicle.id,
      vehicle.brand,
      vehicle.model,
      nullableText(vehicle.version),
      toNumber(vehicle.year),
      vehicle.plate,
      nullableText(vehicle.vin),
      nullableText(vehicle.engineNumber),
      nullableText(vehicle.colorExterior),
      nullableText(vehicle.colorInterior),
      vehicle.transmission,
      nullableText(vehicle.fuel),
      nullableText(vehicle.engine),
      toNumber(vehicle.cylinders),
      toNumber(vehicle.doors, 4),
      nullableText(vehicle.bodyType),
      nullableText(vehicle.traction),
      toNumber(vehicle.mileage),
      toNumber(vehicle.passengerCapacity, 5),
      nullableText(vehicle.mechanicalStatus),
      nullableText(vehicle.aestheticStatus),
      nullableText(vehicle.legalStatus),
      nullableText(vehicle.insuranceProvider),
      nullableText(vehicle.insuranceExpiry),
      toNumber(vehicle.purchasePrice),
      toNumber(vehicle.reconditioningCost),
      toNumber(vehicle.salePrice),
      toNumber(vehicle.minimumPrice),
      toNumber(vehicle.estimatedMargin),
      nullableText(vehicle.branch),
      nullableText(vehicle.lotLocation),
      nullableText(vehicle.conditionTag),
      vehicle.status,
      nullableText(vehicle.origin),
      toNumber(vehicle.previousOwners),
      toNumber(vehicle.score),
      nullableText(vehicle.entryDate),
      nullableText(vehicle.registeredBy),
      nullableText(vehicle.notes)
    ]);
  }
}

async function seedActivities(client) {
  const { rows } = await client.query('SELECT COUNT(*)::int AS total FROM activities');
  if (rows[0].total > 0) {
    return;
  }

  const activities = readSeedCollection('activity.json');
  for (const activity of activities) {
    await client.query(`
      INSERT INTO activities (id, type, description, user_name, vehicle_id, timestamp)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (id) DO NOTHING
    `, [
      toNumber(activity.id),
      activity.type,
      activity.description,
      activity.user,
      nullableText(activity.vehicleId),
      activity.timestamp
    ]);
  }

  await client.query(`
    SELECT setval(
      pg_get_serial_sequence('activities', 'id'),
      COALESCE((SELECT MAX(id) FROM activities), 1),
      true
    )
  `);
}

async function initializeDatabase() {
  if (!isDatabaseEnabled()) {
    return false;
  }

  if (initializationPromise) {
    return initializationPromise;
  }

  initializationPromise = (async () => {
    const schemaPath = path.join(PROJECT_ROOT, 'database', 'postgresql_schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
    const client = await getPool().connect();

    try {
      await client.query('BEGIN');
      await client.query(schemaSql);
      await seedUsers(client);
      await seedVehicles(client);
      await seedActivities(client);
      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      initializationPromise = null;
      throw error;
    } finally {
      client.release();
    }
  })();

  return initializationPromise;
}

async function getStorageHealth() {
  if (!isDatabaseEnabled()) {
    return {
      driver: 'local-json',
      status: 'disabled'
    };
  }

  try {
    await query('SELECT 1');
    return {
      driver: 'postgres',
      status: 'up'
    };
  } catch (error) {
    return {
      driver: 'postgres',
      status: 'down',
      message: error.message
    };
  }
}

async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

module.exports = {
  isDatabaseEnabled,
  query,
  initializeDatabase,
  getStorageHealth,
  closeDatabase
};
