const http = require('http');
const { createApp } = require('./src/app');
const { HOST, PORT } = require('./src/config/env');
const { initializeDatabase, isDatabaseEnabled } = require('./src/lib/database');

async function startServer() {
  try {
    if (isDatabaseEnabled()) {
      await initializeDatabase();
      console.log('Base de datos PostgreSQL lista.');
    }

    const server = http.createServer(createApp());
    server.listen(PORT, HOST, () => {
      console.log(`Nexus Auto Control disponible en http://${HOST}:${PORT}`);
    });
  } catch (error) {
    console.error('No se pudo iniciar el servidor.', error);
    process.exit(1);
  }
}

startServer();
