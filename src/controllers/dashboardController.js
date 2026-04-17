const { sendJson } = require('../lib/http');
const { getDashboardSummary, getStatusDistribution } = require('../services/vehicleService');
const { listRecent } = require('../services/activityService');

async function summary(request, response) {
  const data = await getDashboardSummary();
  sendJson(response, 200, {
    ok: true,
    data,
    chartReady: true
  }, request, { endpoint: '/api/dashboard/summary', action: 'dashboard-summary' });
}

async function activity(request, response) {
  const data = await listRecent(8);
  sendJson(response, 200, {
    ok: true,
    data,
    count: data.length
  }, request, { endpoint: '/api/dashboard/activity', action: 'dashboard-activity' });
}

async function statusDistribution(request, response) {
  const data = await getStatusDistribution();
  sendJson(response, 200, {
    ok: true,
    data,
    total: Object.values(data).reduce((accumulator, value) => accumulator + value, 0)
  }, request, { endpoint: '/api/dashboard/status-distribution', action: 'dashboard-status' });
}

module.exports = {
  summary,
  activity,
  statusDistribution
};
