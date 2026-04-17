const { initializeDatabase, closeDatabase, isDatabaseEnabled } = require('../src/lib/database');

async function main() {
  if (!isDatabaseEnabled()) {
    console.error('DATABASE_URL no configurada.');
    process.exit(1);
  }

  await initializeDatabase();
  console.log('Base de datos inicializada correctamente.');
  await closeDatabase();
}

main().catch(async error => {
  console.error('Error al inicializar la base de datos.', error);
  await closeDatabase();
  process.exit(1);
});
