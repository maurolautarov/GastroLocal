const express = require('express');
const { getDb } = require('../db/connection');
const { hashSecret } = require('../utils/crypto');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

const USERNAME_PATTERN = /^[a-z0-9._-]{2,30}$/;
const ALLOWED_ROLES = new Set(['dueño', 'mozo']);

function mapUserRow(row) {
  return {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    role: row.role,
    active: Boolean(row.active),
    created_at: row.created_at
  };
}

router.use(requireAuth, requireRole('dueño'));

router.get('/', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT id, username, full_name, role, active, created_at
      FROM users
      ORDER BY CASE WHEN role = 'dueño' THEN 0 ELSE 1 END, full_name COLLATE NOCASE ASC
    `)
    .all();

  return res.json({ users: rows.map(mapUserRow) });
});

router.post('/', (req, res) => {
  const body = req.body || {};
  const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const pin = typeof body.pin === 'string' ? body.pin.trim() : '';
  const role = typeof body.role === 'string' ? body.role.trim() : 'mozo';

  if (fullName.length < 2 || fullName.length > 60) {
    return res.status(400).json({
      error: 'El nombre visible debe tener entre 2 y 60 caracteres.'
    });
  }

  if (!USERNAME_PATTERN.test(username)) {
    return res.status(400).json({
      error: 'El usuario debe tener entre 2 y 30 caracteres (letras minúsculas, números, punto, guion o guion bajo).'
    });
  }

  if (pin.length < 4 || pin.length > 32) {
    return res.status(400).json({
      error: 'El PIN o contraseña debe tener entre 4 y 32 caracteres.'
    });
  }

  if (!ALLOWED_ROLES.has(role)) {
    return res.status(400).json({ error: 'Rol inválido. Usá "mozo" o "dueño".' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    return res.status(409).json({
      error: `El usuario "${username}" ya existe.`
    });
  }

  const info = db
    .prepare(`
      INSERT INTO users (username, full_name, pin_hash, role, active)
      VALUES (?, ?, ?, ?, 1)
    `)
    .run(username, fullName, hashSecret(pin), role);

  const created = db
    .prepare('SELECT id, username, full_name, role, active, created_at FROM users WHERE id = ?')
    .get(info.lastInsertRowid);

  return res.status(201).json({ user: mapUserRow(created) });
});

router.patch('/:id/status', (req, res) => {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ error: 'ID de usuario inválido.' });
  }

  if (!req.body || typeof req.body.active !== 'boolean') {
    return res.status(400).json({ error: 'Indicá el nuevo estado (active: true/false).' });
  }

  const nextActive = req.body.active;

  if (userId === req.user.id && !nextActive) {
    return res.status(400).json({
      error: 'No podés deshabilitar tu propio usuario mientras estás conectado.'
    });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT id, username, full_name, role, active, created_at FROM users WHERE id = ?')
    .get(userId);

  if (!existing) {
    return res.status(404).json({ error: 'Usuario no encontrado.' });
  }

  const updateUserStatus = db.transaction(() => {
    db.prepare('UPDATE users SET active = ? WHERE id = ?').run(nextActive ? 1 : 0, userId);

    if (!nextActive) {
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
    }
  });

  updateUserStatus();

  const updated = db
    .prepare('SELECT id, username, full_name, role, active, created_at FROM users WHERE id = ?')
    .get(userId);

  return res.json({ user: mapUserRow(updated) });
});

module.exports = router;
