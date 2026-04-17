const { URL } = require('url');
const { serveStatic, sendJson, methodNotAllowed } = require('./lib/http');
const { getSession } = require('./lib/auth');
const { getStorageHealth } = require('./lib/database');
const authController = require('./controllers/authController');
const dashboardController = require('./controllers/dashboardController');
const vehicleController = require('./controllers/vehicleController');
const reportController = require('./controllers/reportController');
const { REQUIRE_AUTH, CORS_ORIGIN } = require('./config/env');
const { getDashboardSummary } = require('./services/vehicleService');

const SERVICE_STARTED_AT = new Date();
const SERVICE_UP_TIME = () => Date.now() - SERVICE_STARTED_AT.getTime();

const API_INDEX = [
  {
    method: 'GET',
    path: '/api',
    description: 'Catalogo de endpoints y estado de la API.'
  },
  {
    method: 'GET',
    path: '/api/health',
    description: 'Estado de la API y del servidor.'
  },
  {
    method: 'POST',
    path: '/api/auth/login',
    description: 'Autenticacion opcional si REQUIRE_AUTH=true.'
  },
  {
    method: 'GET',
    path: '/api/auth/me',
    description: 'Sesion activa cuando la autenticacion esta habilitada.'
  },
  {
    method: 'POST',
    path: '/api/auth/logout',
    description: 'Cierra la sesion activa.'
  },
  {
    method: 'GET',
    path: '/api/dashboard/summary',
    description: 'Resumen general del inventario.'
  },
  {
    method: 'GET',
    path: '/api/dashboard/activity',
    description: 'Ultimos movimientos registrados.'
  },
  {
    method: 'GET',
    path: '/api/dashboard/status-distribution',
    description: 'Distribucion de inventario por estatus.'
  },
  {
    method: 'GET',
    path: '/api/vehicles',
    description: 'Listado de vehiculos con filtros search, status y brand.'
  },
  {
    method: 'GET',
    path: '/api/vehicles/:id',
    description: 'Detalle de vehiculo por ID.'
  },
  {
    method: 'POST',
    path: '/api/vehicles',
    description: 'Crear vehiculo.'
  },
  {
    method: 'PUT',
    path: '/api/vehicles/:id',
    description: 'Actualizar vehiculo.'
  },
  {
    method: 'DELETE',
    path: '/api/vehicles/:id',
    description: 'Eliminar vehiculo.'
  },
  {
    method: 'PATCH',
    path: '/api/vehicles/:id/status',
    description: 'Actualizar estatus del vehiculo.'
  },
  {
    method: 'GET',
    path: '/api/reports/overview',
    description: 'Resumen ejecutivo y top de marcas.'
  }
];

function getAllowedOrigins() {
  return String(CORS_ORIGIN || '*')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
}

function resolveCorsOrigin(request) {
  const allowedOrigins = getAllowedOrigins();
  if (!allowedOrigins.length || allowedOrigins.includes('*')) {
    return '*';
  }

  const requestOrigin = request.headers.origin;
  if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
    return requestOrigin;
  }

  return allowedOrigins[0];
}

function setCorsHeaders(request, response) {
  const corsOrigin = resolveCorsOrigin(request);
  response.setHeader('Access-Control-Allow-Origin', corsOrigin);
  response.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Request-Id');
  response.setHeader('Vary', 'Origin');
}

function isAuthenticated(request, response) {
  const session = getSession(request);
  if (!session) {
    sendJson(response, 401, { ok: false, message: 'Autenticacion requerida.' }, request);
    return false;
  }
  return true;
}

function normalizeApiPath(pathname) {
  if (!pathname) {
    return '/';
  }

  if (pathname === '/api' || pathname === '/api/') {
    return '/api';
  }

  return pathname.replace(/\/+$/, '');
}

async function buildCommonMeta() {
  let summary;

  try {
    summary = await getDashboardSummary();
  } catch (error) {
    summary = {
      total: 0,
      available: 0,
      reserved: 0,
      workshop: 0,
      sold: 0
    };
  }

  return {
    mode: REQUIRE_AUTH ? 'private' : 'public',
    startedAt: SERVICE_STARTED_AT.toISOString(),
    uptimeMs: SERVICE_UP_TIME(),
    uptimeHuman: `${Math.floor(SERVICE_UP_TIME() / 1000)}s`,
    resources: {
      vehiclesTotal: summary.total,
      vehiclesAvailable: summary.available,
      vehiclesReserved: summary.reserved,
      vehiclesWorkshop: summary.workshop,
      vehiclesSold: summary.sold
    },
    runtime: {
      node: process.version,
      platform: process.platform,
      pid: process.pid
    }
  };
}

function createInfoResponse(extra = {}) {
  return {
    ok: true,
    name: 'Nexus Auto Control API',
    version: '2.0.0',
    endpoints: API_INDEX,
    docs: '/api',
    integrations: {
      postmanCollection: '/postman/NexusAutoControl.postman_collection.json',
      postmanEnvironment: '/postman/NexusAutoControl.local.postman_environment.json'
    },
    ...extra
  };
}

async function createHealthResponse() {
  const storage = await getStorageHealth();
  return {
    ok: storage.status !== 'down',
    service: 'Nexus Auto Control',
    status: storage.status === 'down' ? 'degraded' : 'up',
    checks: {
      database: storage.driver,
      databaseStatus: storage.status,
      authLayer: REQUIRE_AUTH ? 'active' : 'disabled'
    }
  };
}

function createNotFoundResponse(request) {
  const hasSlash = request.url?.endsWith('/') ? 'present' : 'missing';
  return {
    ok: false,
    message: 'Ruta no encontrada.',
    hint: 'Consulta /api para revisar las rutas disponibles.',
    normalizedPath: normalizeApiPath(new URL(request.url, 'http://localhost').pathname),
    requestPathHasTrailingSlash: hasSlash
  };
}

function createMethodNotAllowed(response, request, allowedMethods) {
  methodNotAllowed(response, request, {
    endpoint: request.url,
    allowedMethods
  });
}

function createApp() {
  return async function app(request, response) {
    try {
      setCorsHeaders(request, response);

      if (request.method === 'OPTIONS') {
        response.writeHead(204);
        response.end();
        return;
      }

      const url = new URL(request.url, 'http://localhost');
      const requestPath = normalizeApiPath(url.pathname);

      if (requestPath === '/api') {
        if (request.method !== 'GET') {
          createMethodNotAllowed(response, request, 'GET');
          return;
        }

        sendJson(response, 200, createInfoResponse({
          message: 'Bienvenido a la API de Nexus Auto Control.',
          quickStart: {
            login: 'POST /api/auth/login',
            health: 'GET /api/health',
            vehicles: 'GET /api/vehicles',
            dashboard: 'GET /api/dashboard/summary'
          },
          testing: {
            postman: 'Importa /postman/NexusAutoControl.postman_collection.json en Postman.',
            environment: 'Usa /postman/NexusAutoControl.local.postman_environment.json para variables locales.'
          },
          environment: await buildCommonMeta()
        }), request, { endpoint: '/api', requestScope: 'catalog' });
        return;
      }

      if (requestPath === '/api/health') {
        if (request.method !== 'GET') {
          createMethodNotAllowed(response, request, 'GET');
          return;
        }

        sendJson(response, 200, await createHealthResponse(), request, {
          endpoint: '/api/health',
          requestScope: 'health',
          ...await buildCommonMeta()
        });
        return;
      }

      if (!requestPath.startsWith('/api/')) {
        serveStatic(request, response);
        return;
      }

      if (requestPath === '/api/auth/login' && request.method === 'POST') {
        await authController.login(request, response);
        return;
      }

      if (requestPath === '/api/auth/me' && request.method === 'GET') {
        authController.me(request, response);
        return;
      }

      if (requestPath === '/api/auth/logout' && request.method === 'POST') {
        authController.logout(request, response);
        return;
      }

      if (REQUIRE_AUTH && !isAuthenticated(request, response)) {
        return;
      }

      if (requestPath === '/api/dashboard/summary' && request.method === 'GET') {
        await dashboardController.summary(request, response);
        return;
      }

      if (requestPath === '/api/dashboard/activity' && request.method === 'GET') {
        await dashboardController.activity(request, response);
        return;
      }

      if (requestPath === '/api/dashboard/status-distribution' && request.method === 'GET') {
        await dashboardController.statusDistribution(request, response);
        return;
      }

      if (requestPath === '/api/vehicles') {
        await vehicleController.handleVehicles(request, response, url);
        return;
      }

      const vehicleMatch = requestPath.match(/^\/api\/vehicles\/([^/]+)(?:\/([^/]+))?$/);
      if (vehicleMatch) {
        const [, id, subPath] = vehicleMatch;
        await vehicleController.handleVehicleById(request, response, id, subPath);
        return;
      }

      if (requestPath === '/api/reports/overview' && request.method === 'GET') {
        await reportController.overview(request, response);
        return;
      }

      sendJson(response, 404, createNotFoundResponse(request), request, { requestPath });
    } catch (error) {
      console.error(error);
      sendJson(response, 500, { ok: false, message: 'Error interno del servidor.' }, request, { requestPath: request.url });
    }
  };
}

module.exports = {
  createApp
};
