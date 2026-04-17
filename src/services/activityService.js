const { readCollection, writeCollection } = require('../repositories/jsonRepository');
const { isDatabaseEnabled, query } = require('../lib/database');

function mapActivityRecord(record) {
  if (!record) {
    return null;
  }

  if ('user_name' in record || 'vehicle_id' in record) {
    return {
      id: Number(record.id),
      type: record.type,
      description: record.description,
      user: record.user_name,
      vehicleId: record.vehicle_id || null,
      timestamp: new Date(record.timestamp).toISOString()
    };
  }

  return { ...record };
}

async function listRecent(limit = 8) {
  if (isDatabaseEnabled()) {
    const { rows } = await query(`
      SELECT id, type, description, user_name, vehicle_id, timestamp
      FROM activities
      ORDER BY timestamp DESC
      LIMIT $1
    `, [limit]);

    return rows.map(mapActivityRecord);
  }

  const activity = readCollection('activity.json');
  return activity
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit);
}

async function registerActivity(type, description, user, vehicleId) {
  if (isDatabaseEnabled()) {
    const { rows } = await query(`
      INSERT INTO activities (type, description, user_name, vehicle_id)
      VALUES ($1, $2, $3, $4)
      RETURNING id, type, description, user_name, vehicle_id, timestamp
    `, [type, description, user, vehicleId || null]);

    return mapActivityRecord(rows[0]);
  }

  const activity = readCollection('activity.json');
  const nextId = activity.length ? Math.max(...activity.map(item => item.id)) + 1 : 1;

  const record = {
    id: nextId,
    type,
    description,
    user,
    vehicleId: vehicleId || null,
    timestamp: new Date().toISOString()
  };

  activity.push(record);
  writeCollection('activity.json', activity);
  return record;
}

module.exports = {
  listRecent,
  registerActivity
};
