const fs = require('fs');
const path = require('path');
const { PUBLIC_DIR } = require('../config/env');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const API_NAME = 'Nexus Auto Control API';
const API_VERSION = '1.1.0';

function getRequestId(request) {
  return request?.headers?.['x-request-id']
    || `nexus-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizePayload(payload) {
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    return { ...payload };
  }

  return { data: payload };
}

function sendJson(response, statusCode, payload, request, extraMeta = {}) {
  const jsonPayload = normalizePayload(payload);
  const incomingMeta = jsonPayload.meta && typeof jsonPayload.meta === 'object' ? jsonPayload.meta : {};
  const requestId = getRequestId(request);
  const requestPath = request?.url
    ? new URL(request.url, `http://${request.headers?.host || 'localhost'}`).pathname
    : null;

  jsonPayload.meta = {
    service: API_NAME,
    version: API_VERSION,
    generatedAt: new Date().toISOString(),
    statusCode,
    requestId,
    method: request?.method || null,
    path: requestPath,
    ...incomingMeta,
    ...extraMeta
  };

  response.setHeader('X-Request-Id', requestId);
  response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(jsonPayload));
}

function sendText(response, statusCode, text) {
  response.writeHead(statusCode, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end(text);
}

function parseBody(request) {
  return new Promise((resolve, reject) => {
    let raw = '';
    request.on('data', chunk => {
      raw += chunk;
      if (raw.length > 1e6) {
        reject(new Error('Payload demasiado grande.'));
        request.connection.destroy();
      }
    });
    request.on('end', () => {
      if (!raw) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(new Error('JSON invalido.'));
      }
    });
    request.on('error', reject);
  });
}

function serveStatic(request, response) {
  const requestedUrl = (request.url === '/' || request.url === '/index')
    ? '/index.html'
    : request.url;
  const safePath = path.normalize(requestedUrl).replace(/^(\.\.[/\\])+/, '');
  const publicRoot = path.resolve(PUBLIC_DIR);
  const filePath = path.resolve(publicRoot, `.${safePath}`);

  if (!filePath.startsWith(publicRoot)) {
    sendText(response, 403, 'Acceso denegado');
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      sendText(response, 404, 'Recurso no encontrado');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': contentType });
    response.end(content);
  });
}

function notFound(response, request) {
  sendJson(response, 404, { ok: false, message: 'Ruta no encontrada.' }, request, { category: 'routing' });
}

function methodNotAllowed(response, request, extraMeta = {}) {
  sendJson(response, 405, { ok: false, message: 'Metodo no permitido.' }, request, { category: 'routing', ...extraMeta });
}

module.exports = {
  sendJson,
  sendText,
  parseBody,
  serveStatic,
  notFound,
  methodNotAllowed
};
