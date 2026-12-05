const path = require('path');
const express = require('express');
const env = require('./config/env');
const { seedDatabase } = require('./db/seed');
const { getLocalNetworkAddresses } = require('./utils/network');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');

function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (req, res) => {
    res.json({
      ok: true,
      mode: 'local-lan',
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Ruta de API no encontrada.' });
  });

  app.use(express.static(env.PUBLIC_DIR));

  app.get('*', (req, res) => {
    res.sendFile(path.join(env.PUBLIC_DIR, 'index.html'));
  });

  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'JSON inválido en la solicitud.' });
    }

    console.error('[Error]', err);
    return res.status(500).json({ error: 'Error interno del servidor.' });
  });

  return app;
}

function startServer() {
  const seedSummary = seedDatabase();
  const app = createApp();

  app.listen(env.PORT, env.HOST, () => {
    const networkAddresses = getLocalNetworkAddresses();

    console.log('\n======================================================');
    console.log('  GastroLocal — Servidor Local Iniciado (Bloque 2)');
    console.log('======================================================');
    console.log(`  En esta PC:      http://localhost:${env.PORT}`);

    if (networkAddresses.length > 0) {
      console.log('  En red local (teléfonos en el mismo Wi-Fi):');
      for (const item of networkAddresses) {
        console.log(`    -> http://${item.address}:${env.PORT}  [${item.interfaceName}]`);
      }
    } else {
      console.log('  [Aviso] No se detectó una IP de red local IPv4 activa.');
      console.log('          Verificá la conexión Wi-Fi o cableada de la PC.');
    }

    console.log('------------------------------------------------------');
    console.log(`  Base SQLite:     ${env.DB_PATH}`);
    console.log(
      `  Seed inicial:    +${seedSummary.insertedUsers} usuarios, +${seedSummary.insertedProducts} productos`
    );
    console.log('  Escuchando en:   0.0.0.0:' + env.PORT);
    console.log('======================================================\n');
  });
}

startServer();
