const { initSchema } = require('./connection');
const { hashSecret } = require('../utils/crypto');

const INITIAL_USERS = [
  {
    username: 'admin',
    full_name: 'Mauro (Dueño)',
    pin: '1234',
    role: 'dueño',
    active: 1
  },
  {
    username: 'lucas',
    full_name: 'Lucas',
    pin: '1111',
    role: 'mozo',
    active: 1
  },
  {
    username: 'sofia',
    full_name: 'Sofía',
    pin: '2222',
    role: 'mozo',
    active: 1
  }
];

const INITIAL_PRODUCTS = [
  // Bebidas y Tragos (Catálogo)
  {
    name: 'Negroni',
    kind: 'bebida',
    category: 'Tragos',
    price: 6500,
    description: 'Gin, Campari, vermut rosso y piel de naranja.',
    available: 1,
    track_stock: 0,
    stock_quantity: null
  },
  {
    name: 'Fernet con Coca',
    kind: 'bebida',
    category: 'Tragos',
    price: 5500,
    description: 'Fernet Branca con gaseosa cola y hielo.',
    available: 1,
    track_stock: 0,
    stock_quantity: null
  },
  {
    name: 'Gin Tonic',
    kind: 'bebida',
    category: 'Tragos',
    price: 6200,
    description: 'Gin seco, agua tónica y rodaja de limón o pepino.',
    available: 1,
    track_stock: 0,
    stock_quantity: null
  },
  {
    name: 'Cerveza IPA (lata 473ml)',
    kind: 'bebida',
    category: 'Bebidas',
    price: 4200,
    description: 'Cerveza artesanal lupulada bien fría.',
    available: 1,
    track_stock: 1,
    stock_quantity: 24
  },
  {
    name: 'Agua sin gas (500ml)',
    kind: 'bebida',
    category: 'Bebidas',
    price: 2200,
    description: 'Botella individual de agua mineral natural.',
    available: 1,
    track_stock: 1,
    stock_quantity: 30
  },
  {
    name: 'Gaseosa Cola (354ml)',
    kind: 'bebida',
    category: 'Bebidas',
    price: 2800,
    description: 'Lata clásica bien fría.',
    available: 1,
    track_stock: 1,
    stock_quantity: 18
  },

  // Carta de comidas — Entradas
  {
    name: 'Empanadas de carne (x3)',
    kind: 'comida',
    category: 'Entradas',
    price: 6000,
    description: 'Carne cortada a cuchillo, huevo, verdeo y aceitunas.',
    available: 1,
    track_stock: 1,
    stock_quantity: 12
  },
  {
    name: 'Papas bravas',
    kind: 'comida',
    category: 'Entradas',
    price: 5400,
    description: 'Papas rústicas crocantes con salsa brava y alioli.',
    available: 1,
    track_stock: 0,
    stock_quantity: null
  },
  {
    name: 'Provoleta a la plancha',
    kind: 'comida',
    category: 'Entradas',
    price: 7200,
    description: 'Queso provolone grillado con orégano y tomates confitados.',
    available: 1,
    track_stock: 0,
    stock_quantity: null
  },

  // Carta de comidas — Principales
  {
    name: 'Milanesa napolitana con papas',
    kind: 'comida',
    category: 'Principales',
    price: 12500,
    description: 'Bife de ternera con salsa de tomate, mozzarella, jamón y fritas.',
    available: 1,
    track_stock: 0,
    stock_quantity: null
  },
  {
    name: 'Hamburguesa clásica con fritas',
    kind: 'comida',
    category: 'Principales',
    price: 10800,
    description: 'Doble medallón smash, queso cheddar, lechuga, tomate y salsa de la casa.',
    available: 1,
    track_stock: 1,
    stock_quantity: 15
  },
  {
    name: 'Sorrentinos de jamón y queso',
    kind: 'comida',
    category: 'Principales',
    price: 11200,
    description: 'Pasta artesanal rellena con salsa fileto o crema de hierbas.',
    available: 1,
    track_stock: 0,
    stock_quantity: null
  },
  {
    name: 'Salmón grillado con vegetales',
    kind: 'comida',
    category: 'Principales',
    price: 16900,
    description: 'Filet a la plancha con puré de calabaza y espárragos salteados.',
    available: 0,
    track_stock: 0,
    stock_quantity: null
  },

  // Carta de comidas — Postres
  {
    name: 'Flan casero mixto',
    kind: 'comida',
    category: 'Postres',
    price: 4800,
    description: 'Flan tradicional de huevos con dulce de leche y crema batida.',
    available: 1,
    track_stock: 0,
    stock_quantity: null
  },
  {
    name: 'Tiramisú de la casa',
    kind: 'comida',
    category: 'Postres',
    price: 5600,
    description: 'Vainillas embebidas en espresso, crema mascarpone y cacao amargo.',
    available: 1,
    track_stock: 0,
    stock_quantity: null
  },
  {
    name: 'Volcán de chocolate',
    kind: 'comida',
    category: 'Postres',
    price: 5900,
    description: 'Bizcocho tibio de chocolate semiamargo con bocha de helado de crema.',
    available: 1,
    track_stock: 0,
    stock_quantity: null
  }
];

function seedDatabase() {
  const db = initSchema();

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (username, full_name, pin_hash, role, active)
    VALUES (@username, @full_name, @pin_hash, @role, @active)
  `);

  const insertProduct = db.prepare(`
    INSERT OR IGNORE INTO products (
      name, kind, category, price, description, available, track_stock, stock_quantity, active
    )
    VALUES (
      @name, @kind, @category, @price, @description, @available, @track_stock, @stock_quantity, 1
    )
  `);

  // Actualiza productos heredados del Bloque 1 que aún no tenían kind/description/categoría de Carta
  const upgradeLegacyProduct = db.prepare(`
    UPDATE products
    SET
      kind = @kind,
      category = CASE WHEN category = 'Platos' THEN @category ELSE category END,
      description = CASE WHEN description = '' THEN @description ELSE description END
    WHERE name = @name
      AND (description = '' OR category = 'Platos')
  `);

  let insertedUsers = 0;
  let insertedProducts = 0;

  const runSeed = db.transaction(() => {
    for (const user of INITIAL_USERS) {
      const result = insertUser.run({
        username: user.username,
        full_name: user.full_name,
        pin_hash: hashSecret(user.pin),
        role: user.role,
        active: user.active
      });
      insertedUsers += result.changes;
    }

    for (const product of INITIAL_PRODUCTS) {
      upgradeLegacyProduct.run({
        name: product.name,
        kind: product.kind,
        category: product.category,
        description: product.description
      });

      const result = insertProduct.run(product);
      insertedProducts += result.changes;
    }
  });

  runSeed();

  return { insertedUsers, insertedProducts };
}

if (require.main === module) {
  const summary = seedDatabase();
  console.log(
    `[Seed] Base inicializada. Usuarios nuevos: ${summary.insertedUsers}, Productos nuevos: ${summary.insertedProducts}.`
  );
}

module.exports = {
  seedDatabase,
  INITIAL_USERS,
  INITIAL_PRODUCTS
};
