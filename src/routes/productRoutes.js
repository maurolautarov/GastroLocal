const express = require('express');
const { getDb } = require('../db/connection');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

const SORT_CLAUSES = {
  name_asc: 'name COLLATE NOCASE ASC',
  price_asc: 'price ASC, name COLLATE NOCASE ASC',
  price_desc: 'price DESC, name COLLATE NOCASE ASC'
};

const ALLOWED_KINDS = new Set(['bebida', 'comida']);

function mapProductRow(row) {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    category: row.category,
    price: row.price,
    description: row.description || '',
    available: Boolean(row.available),
    track_stock: Boolean(row.track_stock),
    stock_quantity: row.stock_quantity,
    active: Boolean(row.active)
  };
}

router.use(requireAuth);

router.get('/', (req, res) => {
  const sortKey = SORT_CLAUSES[req.query.sort] ? req.query.sort : 'name_asc';
  const orderByClause = SORT_CLAUSES[sortKey];

  const conditions = ['active = 1'];
  const params = [];

  if (typeof req.query.kind === 'string' && ALLOWED_KINDS.has(req.query.kind)) {
    conditions.push('kind = ?');
    params.push(req.query.kind);
  }

  if (typeof req.query.category === 'string' && req.query.category.trim()) {
    conditions.push('category = ?');
    params.push(req.query.category.trim());
  }

  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    const pattern = `%${req.query.q.trim()}%`;
    conditions.push('(name LIKE ? OR description LIKE ? OR category LIKE ?)');
    params.push(pattern, pattern, pattern);
  }

  const db = getDb();
  const rows = db
    .prepare(`
      SELECT id, name, kind, category, price, description, available, track_stock, stock_quantity, active
      FROM products
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderByClause}
    `)
    .all(...params);

  return res.json({
    sort: sortKey,
    products: rows.map(mapProductRow)
  });
});

router.post('/', requireRole('dueño'), (req, res) => {
  const body = req.body || {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const kind = typeof body.kind === 'string' ? body.kind.trim() : 'bebida';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const price = Number(body.price);
  const available = body.available === undefined ? true : Boolean(body.available);
  const trackStock = Boolean(body.track_stock);
  const stockQuantity =
    trackStock && body.stock_quantity !== undefined && body.stock_quantity !== null && body.stock_quantity !== ''
      ? Number(body.stock_quantity)
      : null;

  if (name.length < 2 || name.length > 80) {
    return res.status(400).json({ error: 'El nombre del producto debe tener entre 2 y 80 caracteres.' });
  }

  if (!ALLOWED_KINDS.has(kind)) {
    return res.status(400).json({ error: 'Tipo inválido. Usá "bebida" o "comida".' });
  }

  if (category.length < 2 || category.length > 40) {
    return res.status(400).json({ error: 'La categoría debe tener entre 2 y 40 caracteres.' });
  }

  if (!Number.isFinite(price) || price < 0) {
    return res.status(400).json({ error: 'Ingresá un precio válido mayor o igual a 0.' });
  }

  if (description.length > 200) {
    return res.status(400).json({ error: 'La descripción no puede superar los 200 caracteres.' });
  }

  if (trackStock && (stockQuantity === null || !Number.isInteger(stockQuantity) || stockQuantity < 0)) {
    return res.status(400).json({
      error: 'Si controlás stock numérico, indicá una cantidad inicial entera mayor o igual a 0.'
    });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM products WHERE name COLLATE NOCASE = ?').get(name);
  if (existing) {
    return res.status(409).json({ error: `Ya existe un producto llamado "${name}".` });
  }

  const info = db
    .prepare(`
      INSERT INTO products (
        name, kind, category, price, description, available, track_stock, stock_quantity, active
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `)
    .run(
      name,
      kind,
      category,
      Math.round(price * 100) / 100,
      description,
      available ? 1 : 0,
      trackStock ? 1 : 0,
      trackStock ? stockQuantity : null
    );

  const created = db
    .prepare(
      'SELECT id, name, kind, category, price, description, available, track_stock, stock_quantity, active FROM products WHERE id = ?'
    )
    .get(info.lastInsertRowid);

  return res.status(201).json({ product: mapProductRow(created) });
});

router.patch('/:id/availability', requireRole('dueño'), (req, res) => {
  const productId = Number(req.params.id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ error: 'ID de producto inválido.' });
  }

  if (!req.body || typeof req.body.available !== 'boolean') {
    return res.status(400).json({ error: 'Indicá el estado (available: true/false).' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM products WHERE id = ? AND active = 1').get(productId);
  if (!existing) {
    return res.status(404).json({ error: 'Producto no encontrado.' });
  }

  db.prepare('UPDATE products SET available = ? WHERE id = ?').run(req.body.available ? 1 : 0, productId);

  const updated = db
    .prepare(
      'SELECT id, name, kind, category, price, description, available, track_stock, stock_quantity, active FROM products WHERE id = ?'
    )
    .get(productId);

  return res.json({ product: mapProductRow(updated) });
});

module.exports = router;
