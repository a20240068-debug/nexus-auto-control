const crypto = require('crypto');

const sessions = new Map();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function createSession(user) {
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    createdAt: new Date().toISOString()
  });
  return token;
}

function removeSession(token) {
  sessions.delete(token);
}

function getSession(request) {
  const authHeader = request.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.replace('Bearer ', '').trim();
  const session = sessions.get(token);
  if (!session) {
    return null;
  }
  return { token, user: session };
}

module.exports = {
  hashPassword,
  createSession,
  removeSession,
  getSession
};
