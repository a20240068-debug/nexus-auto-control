const { readCollection, writeCollection } = require('../repositories/jsonRepository');
const { isDatabaseEnabled, query } = require('../lib/database');

function mapUserRecord(record) {
  if (!record) {
    return null;
  }

  if ('password_hash' in record || 'is_active' in record) {
    return {
      id: Number(record.id),
      username: record.username,
      name: record.name,
      role: record.role,
      passwordHash: record.password_hash,
      isActive: Boolean(record.is_active),
      lastLoginAt: record.last_login_at || null
    };
  }

  return { ...record };
}

async function findActiveUserByUsername(username) {
  if (isDatabaseEnabled()) {
    const { rows } = await query(`
      SELECT id, username, name, role, password_hash, is_active, last_login_at
      FROM users
      WHERE username = $1 AND is_active = TRUE
      LIMIT 1
    `, [username]);

    return mapUserRecord(rows[0] || null);
  }

  const users = readCollection('users.json');
  return mapUserRecord(users.find(item => item.username === username && item.isActive) || null);
}

async function touchLastLogin(userId, timestamp) {
  if (isDatabaseEnabled()) {
    await query('UPDATE users SET last_login_at = $2 WHERE id = $1', [userId, timestamp]);
    return;
  }

  const users = readCollection('users.json');
  const target = users.find(item => Number(item.id) === Number(userId));
  if (target) {
    target.lastLoginAt = timestamp;
    writeCollection('users.json', users);
  }
}

module.exports = {
  findActiveUserByUsername,
  touchLastLogin
};
