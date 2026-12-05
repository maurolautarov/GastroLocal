const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..', '..');

const env = {
  PORT: Number(process.env.PORT) || 3000,
  HOST: '0.0.0.0',
  DB_PATH: process.env.DB_PATH || path.join(ROOT_DIR, 'data', 'gastrolocal.db'),
  PUBLIC_DIR: path.join(ROOT_DIR, 'public'),
  SESSION_COOKIE_NAME: 'gastrolocal_session',
  SESSION_TTL_HOURS: Number(process.env.SESSION_TTL_HOURS) || 12
};

module.exports = env;
