const { parseBody, sendJson } = require('../lib/http');
const {
  listVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  updateVehicleStatus
} = require('../services/vehicleService');
const { getSession } = require('../lib/auth');

async function handleVehicles(request, response, url) {
  if (request.method === 'GET') {
    const filters = {
      search: url.searchParams.get('search') || '',
      status: url.searchParams.get('status') || '',
      brand: url.searchParams.get('brand') || ''
    };
    const vehicles = await listVehicles(filters);

    sendJson(response, 200, {
      ok: true,
      data: vehicles,
      filters,
      pagination: {
        count: vehicles.length,
        total: vehicles.length
      },
      links: {
        self: '/api/vehicles',
        statusDistribution: '/api/dashboard/status-distribution'
      }
    }, request);
    return;
  }

  if (request.method === 'POST') {
    try {
      const body = await parseBody(request);
      const session = getSession(request);
      const result = await createVehicle(body, session?.user?.name || 'Sistema');

      if (result.error) {
        sendJson(response, 400, { ok: false, message: result.error }, request, { endpoint: '/api/vehicles', action: 'create' });
        return;
      }

      sendJson(response, 201, {
        ok: true,
        data: result.vehicle,
        message: 'Vehiculo registrado correctamente.',
        links: {
          self: `/api/vehicles/${result.vehicle.id}`,
          list: '/api/vehicles'
        }
      }, request, { endpoint: '/api/vehicles', action: 'create' });
    } catch (error) {
      sendJson(response, 400, { ok: false, message: error.message }, request);
    }
    return;
  }

  sendJson(response, 405, {
    ok: false,
    message: 'Metodo no permitido.',
    allowedMethods: ['GET', 'POST']
  }, request);
}

async function handleVehicleById(request, response, id, subPath) {
  if (!subPath) {
    if (request.method === 'GET') {
      const vehicle = await getVehicleById(id);
      if (!vehicle) {
        sendJson(response, 404, { ok: false, message: 'Vehiculo no encontrado.' }, request, {
          endpoint: `/api/vehicles/${id}`,
          action: 'get-one'
        });
        return;
      }

      sendJson(response, 200, {
        ok: true,
        data: vehicle,
        links: {
          list: '/api/vehicles',
          status: `/api/vehicles/${id}/status`
        }
      }, request, { endpoint: `/api/vehicles/${id}`, action: 'get-one' });
      return;
    }

    if (request.method === 'PUT') {
      try {
        const body = await parseBody(request);
        const session = getSession(request);
        const result = await updateVehicle(id, body, session?.user?.name || 'Sistema');

        if (result.error) {
          sendJson(response, 400, { ok: false, message: result.error }, request, {
            endpoint: `/api/vehicles/${id}`,
            action: 'update'
          });
          return;
        }

        sendJson(response, 200, {
          ok: true,
          data: result.vehicle,
          message: 'Vehiculo actualizado correctamente.',
          links: {
            self: `/api/vehicles/${result.vehicle.id}`,
            status: `/api/vehicles/${result.vehicle.id}/status`
          }
        }, request, { endpoint: `/api/vehicles/${id}`, action: 'update' });
      } catch (error) {
        sendJson(response, 400, { ok: false, message: error.message }, request);
      }
      return;
    }

    if (request.method === 'DELETE') {
      const session = getSession(request);
      const result = await deleteVehicle(id, session?.user?.name || 'Sistema');

      if (result.error) {
        sendJson(response, 404, { ok: false, message: result.error }, request, {
          endpoint: `/api/vehicles/${id}`,
          action: 'delete'
        });
        return;
      }

      sendJson(response, 200, {
        ok: true,
        data: result.vehicle,
        message: 'Vehiculo eliminado correctamente.',
        links: {
          list: '/api/vehicles'
        }
      }, request, { endpoint: `/api/vehicles/${id}`, action: 'delete' });
      return;
    }

    sendJson(response, 405, {
      ok: false,
      message: 'Metodo no permitido.',
      allowedMethods: ['GET', 'PUT', 'DELETE']
    }, request, { endpoint: `/api/vehicles/${id}` });
    return;
  }

  if (subPath === 'status' && request.method === 'PATCH') {
    try {
      const body = await parseBody(request);
      const session = getSession(request);
      const result = await updateVehicleStatus(id, body.status, session?.user?.name || 'Sistema');

      if (result.error) {
        sendJson(response, 400, { ok: false, message: result.error }, request, {
          endpoint: `/api/vehicles/${id}/status`,
          action: 'update-status'
        });
        return;
      }

      sendJson(response, 200, {
        ok: true,
        data: result.vehicle,
        message: 'Estatus actualizado correctamente.',
        links: {
          self: `/api/vehicles/${result.vehicle.id}`,
          list: '/api/vehicles'
        }
      }, request, { endpoint: `/api/vehicles/${id}/status`, action: 'update-status' });
    } catch (error) {
      sendJson(response, 400, { ok: false, message: error.message }, request);
    }
    return;
  }

  sendJson(response, 405, {
    ok: false,
    message: 'Metodo no permitido.',
    allowedMethods: ['PATCH']
  }, request, { endpoint: `/api/vehicles/${id}` });
}

module.exports = {
  handleVehicles,
  handleVehicleById
};
