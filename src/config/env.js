const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

function resolveDir(dirPath, fallback) {
  const finalPath = dirPath || fallback;
  return path.isAbsolute(finalPath)
    ? finalPath
    : path.join(PROJECT_ROOT, finalPath);
}

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = resolveDir(process.env.PUBLIC_DIR, 'public');
const DATA_DIR = resolveDir(process.env.DATA_DIR, 'data');
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const DATABASE_URL = process.env.DATABASE_URL || '';
const DATABASE_SSL = process.env.DATABASE_SSL === 'true';
const REQUIRE_AUTH = process.env.REQUIRE_AUTH === 'true';

module.exports = {
  PROJECT_ROOT,
  PORT,
  HOST,
  PUBLIC_DIR,
  DATA_DIR,
  CORS_ORIGIN,
  DATABASE_URL,
  DATABASE_SSL,
  REQUIRE_AUTH
};
