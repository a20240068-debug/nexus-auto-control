const { parseBody, sendJson } = require('../lib/http');
const { hashPassword, createSession, removeSession, getSession } = require('../lib/auth');
const { findActiveUserByUsername, touchLastLogin } = require('../services/userService');

async function login(request, response) {
  try {
    const body = await parseBody(request);
    const user = await findActiveUserByUsername(body.username);

    if (!user || user.passwordHash !== hashPassword(body.password || '')) {
      sendJson(response, 401, { ok: false, message: 'Credenciales invalidas.' }, request);
      return;
    }

    const now = new Date().toISOString();
    await touchLastLogin(user.id, now);

    const token = createSession(user);
    sendJson(response, 200, {
      ok: true,
      token,
      tokenType: 'Bearer',
      expiresInMinutes: 480,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role
      }
    }, request, { endpoint: '/api/auth/login', action: 'login' });
  } catch (error) {
    sendJson(response, 400, { ok: false, message: error.message }, request);
  }
}

function me(request, response) {
  const session = getSession(request);
  if (!session) {
    sendJson(response, 401, { ok: false, message: 'Sesion no valida.' }, request);
    return;
  }

  sendJson(response, 200, { ok: true, user: session.user }, request, { endpoint: '/api/auth/me', action: 'session-check' });
}

function logout(request, response) {
  const session = getSession(request);
  if (session) {
    removeSession(session.token);
  }

  sendJson(response, 200, { ok: true, message: 'Sesion cerrada.' }, request, { endpoint: '/api/auth/logout', action: 'logout' });
}

module.exports = {
  login,
  me,
  logout
};
