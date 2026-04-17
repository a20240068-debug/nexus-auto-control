const { sendJson } = require('../lib/http');
const { getReportsOverview } = require('../services/vehicleService');

async function overview(request, response) {
  const data = await getReportsOverview();

  sendJson(response, 200, {
    ok: true,
    data,
    generatedOn: new Date().toISOString(),
    message: 'Resumen ejecutivo generado.'
  }, request, { endpoint: '/api/reports/overview', action: 'report-overview' });
}

module.exports = {
  overview
};
