const express = require('express');
const { getDb } = require('../db/connection');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

function fetchOrdersWithItems(db, limit = 30) {
  const orders = db
    .prepare(`
      SELECT
        o.id,
        o.user_id,
        u.full_name AS waiter_name,
        u.username AS waiter_username,
        u.role AS waiter_role,
        o.table_ref,
        o.notes,
        o.status,
        o.total_amount,
        o.created_at
      FROM orders o
      JOIN users u ON u.id = o.user_id
      ORDER BY o.id DESC
      LIMIT ?
    `)
    .all(limit);

  if (orders.length === 0) {
    return [];
  }

  const orderIds = orders.map((o) => o.id);
  const placeholders = orderIds.map(() => '?').join(',');
  const items = db
    .prepare(`
      SELECT id, order_id, product_id, product_name, unit_price, quantity, subtotal
      FROM order_items
      WHERE order_id IN (${placeholders})
      ORDER BY id ASC
    `)
    .all(...orderIds);

  const itemsByOrder = new Map();
  for (const item of items) {
    if (!itemsByOrder.has(item.order_id)) {
      itemsByOrder.set(item.order_id, []);
    }
    itemsByOrder.get(item.order_id).push(item);
  }

  return orders.map((order) => ({
    ...order,
    items: itemsByOrder.get(order.id) || []
  }));
}

router.get('/', (req, res) => {
  const db = getDb();
  const orders = fetchOrdersWithItems(db, 30);
  return res.json({ orders });
});

router.post('/', (req, res) => {
  const body = req.body || {};
  const tableRef = typeof body.table_ref === 'string' ? body.table_ref.trim() : '';
  const notes = typeof body.notes === 'string' ? body.notes.trim() : '';
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (tableRef.length < 2 || tableRef.length > 50) {
    return res.status(400).json({
      error: 'Indicá una mesa o referencia válida (entre 2 y 50 caracteres).'
    });
  }

  if (notes.length > 200) {
    return res.status(400).json({
      error: 'Las notas no pueden superar los 200 caracteres.'
    });
  }

  if (rawItems.length === 0) {
    return res.status(400).json({
      error: 'El pedido debe tener al menos un producto.'
    });
  }

  const mergedQuantities = new Map();
  for (const entry of rawItems) {
    const productId = Number(entry && entry.product_id);
    const quantity = Number(entry && entry.quantity);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'Producto inválido en el pedido.' });
    }
    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 99) {
      return res.status(400).json({ error: 'La cantidad debe ser un entero entre 1 y 99.' });
    }

    mergedQuantities.set(productId, (mergedQuantities.get(productId) || 0) + quantity);
  }

  const db = getDb();
  const findProduct = db.prepare(`
    SELECT id, name, price, available, active
    FROM products
    WHERE id = ?
  `);

  const insertOrder = db.prepare(`
    INSERT INTO orders (user_id, table_ref, notes, status, total_amount)
    VALUES (?, ?, ?, 'confirmado', ?)
  `);

  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, subtotal)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  let createdOrderId;
  try {
    const createOrderTx = db.transaction(() => {
      const preparedItems = [];
      let totalAmount = 0;

      for (const [productId, quantity] of mergedQuantities.entries()) {
        const product = findProduct.get(productId);
        if (!product || product.active !== 1) {
          const err = new Error('Uno de los productos seleccionados ya no existe.');
          err.statusCode = 404;
          throw err;
        }
        if (product.available !== 1) {
          const err = new Error(`"${product.name}" figura temporalmente no disponible.`);
          err.statusCode = 400;
          throw err;
        }

        const unitPrice = Number(product.price);
        const subtotal = Math.round(unitPrice * quantity * 100) / 100;
        totalAmount = Math.round((totalAmount + subtotal) * 100) / 100;

        preparedItems.push({
          product_id: product.id,
          product_name: product.name,
          unit_price: unitPrice,
          quantity,
          subtotal
        });
      }

      const orderResult = insertOrder.run(req.user.id, tableRef, notes, totalAmount);
      const orderId = Number(orderResult.lastInsertRowid);

      for (const item of preparedItems) {
        insertOrderItem.run(
          orderId,
          item.product_id,
          item.product_name,
          item.unit_price,
          item.quantity,
          item.subtotal
        );
      }

      return orderId;
    });

    createdOrderId = createOrderTx();
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    throw err;
  }

  const createdOrder = fetchOrdersWithItems(db, 1).find((o) => o.id === createdOrderId) ||
    fetchOrdersWithItems(db, 10).find((o) => o.id === createdOrderId);

  return res.status(201).json({ order: createdOrder });
});

module.exports = router;
