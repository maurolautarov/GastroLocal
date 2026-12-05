const express = require('express');
const env = require('../config/env');
const { getDb } = require('../db/connection');
const { generateSessionToken, hashToken, verifySecret } = require('../utils/crypto');
const {
  requireAuth,
  setSessionCookie,
  clearSessionCookie,
  extractSessionToken
} = require('../middleware/auth');

const router = express.Router();

router.post('/login', (req, res) => {
  const rawUsername = req.body && req.body.username;
  const rawPin = req.body && req.body.pin;

  if (typeof rawUsername !== 'string' || typeof rawPin !== 'string') {
    return res.status(400).json({ error: 'Ingresá usuario y PIN.' });
  }

  const username = rawUsername.trim().toLowerCase();
  const pin = rawPin.trim();

  if (!username || !pin) {
    return res.status(400).json({ error: 'Completá usuario y PIN.' });
  }

  const db = getDb();
  const user = db
    .prepare(`
      SELECT id, username, full_name, pin_hash, role, active
      FROM users
      WHERE username = ?
    `)
    .get(username);

  if (!user || !verifySecret(pin, user.pin_hash)) {
    return res.status(401).json({ error: 'Usuario o PIN incorrecto.' });
  }

  if (user.active !== 1) {
    return res.status(403).json({
      error: 'Este usuario está deshabilitado. Consultá con el dueño.'
    });
  }

  const nowIso = new Date().toISOString();
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(nowIso);

  const token = generateSessionToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 60 * 60 * 1000).toISOString();
  const userAgent = String(req.headers['user-agent'] || '').slice(0, 250);

  db.prepare(`
    INSERT INTO sessions (token_hash, user_id, user_agent, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(tokenHash, user.id, userAgent, expiresAt);

  setSessionCookie(res, token);

  return res.json({
    user: {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role: user.role,
      active: Boolean(user.active)
    }
  });
});

router.post('/logout', (req, res) => {
  const token = extractSessionToken(req);
  if (token) {
    const db = getDb();
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
  }

  clearSessionCookie(res);
  return res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;
