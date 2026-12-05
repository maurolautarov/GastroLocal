const env = require('../config/env');
const { getDb } = require('../db/connection');
const { hashToken } = require('../utils/crypto');

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') {
    return cookies;
  }

  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const separatorIndex = pair.indexOf('=');
    if (separatorIndex === -1) continue;

    const key = pair.slice(0, separatorIndex).trim();
    const rawValue = pair.slice(separatorIndex + 1).trim();
    if (!key) continue;

    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }

  return cookies;
}

function extractSessionToken(req) {
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[env.SESSION_COOKIE_NAME]) {
    return cookies[env.SESSION_COOKIE_NAME];
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return null;
}

function setSessionCookie(res, token) {
  res.cookie(env.SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: env.SESSION_TTL_HOURS * 60 * 60 * 1000
  });
}

function clearSessionCookie(res) {
  res.clearCookie(env.SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/'
  });
}

function requireAuth(req, res, next) {
  const token = extractSessionToken(req);
  if (!token) {
    return res.status(401).json({
      error: 'Sesión no iniciada. Ingresá con tu usuario y PIN.'
    });
  }

  const db = getDb();
  const tokenHash = hashToken(token);

  const session = db
    .prepare(`
      SELECT
        s.token_hash,
        s.expires_at,
        u.id AS user_id,
        u.username,
        u.full_name,
        u.role,
        u.active
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
    `)
    .get(tokenHash);

  if (!session) {
    clearSessionCookie(res);
    return res.status(401).json({
      error: 'Sesión inválida o cerrada. Volvé a iniciar sesión.'
    });
  }

  if (Date.parse(session.expires_at) <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    clearSessionCookie(res);
    return res.status(401).json({
      error: 'Tu sesión venció. Volvé a iniciar sesión.'
    });
  }

  if (session.active !== 1) {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(session.user_id);
    clearSessionCookie(res);
    return res.status(403).json({
      error: 'Tu usuario está deshabilitado. Consultá con el dueño.'
    });
  }

  req.user = {
    id: session.user_id,
    username: session.username,
    full_name: session.full_name,
    role: session.role,
    active: Boolean(session.active)
  };
  req.sessionTokenHash = session.token_hash;

  return next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Sesión requerida.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'No tenés permisos para realizar esta acción.'
      });
    }

    return next();
  };
}

module.exports = {
  requireAuth,
  requireRole,
  setSessionCookie,
  clearSessionCookie,
  extractSessionToken
};
