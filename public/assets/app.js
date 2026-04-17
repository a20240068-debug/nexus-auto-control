const state = {
  token: localStorage.getItem('nexus_token') || '',
  user: JSON.parse(localStorage.getItem('nexus_user') || 'null'),
  vehicles: [],
  editingVehicleId: null
};
const PUBLIC_MODE = true;

const palette = ['#37d6ff', '#5cff98', '#ffcb63', '#ff6b9f', '#9f8cff', '#4ee4bf'];

const loginView = document.getElementById('loginView');
const appView = document.getElementById('appView');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const vehicleForm = document.getElementById('vehicleForm');
const vehicleTableBody = document.getElementById('vehicleTableBody');
const formMessage = document.getElementById('formMessage');
const formTitle = document.getElementById('formTitle');
const sectionTitle = document.getElementById('sectionTitle');
const menuItems = [...document.querySelectorAll('.menu-item')];
const sections = [...document.querySelectorAll('.section-panel')];
const brandFilter = document.getElementById('brandFilter');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');

function currency(value) {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(Number(value || 0));
}

function formatDateTime(value) {
  const date = new Date(value);
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

function updateLiveDateTime() {
  document.getElementById('liveDateTime').textContent = formatDateTime(new Date());
}

function setAuth(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem('nexus_token', token);
  localStorage.setItem('nexus_user', JSON.stringify(user));
}

function clearAuth() {
  state.token = '';
  state.user = null;
  localStorage.removeItem('nexus_token');
  localStorage.removeItem('nexus_user');
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
      ...(options.headers || {})
    }
  });

  const payload = await response.json().catch(() => ({ ok: false, message: 'Respuesta inválida del servidor.' }));

  if (!response.ok) {
    throw new Error(payload.message || 'Error de servidor.');
  }

  return payload;
}

async function login(username, password) {
  const payload = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  });

  setAuth(payload.token, payload.user);
}

async function logout() {
  try {
    if (state.token) {
      await api('/api/auth/logout', { method: 'POST' });
    }
  } catch (_) {
    // no-op
  } finally {
    clearAuth();
    if (PUBLIC_MODE) {
      setAuth('public', { id: 'public', name: 'Usuario público', role: 'Visitante' });
      showApp();
      await refreshAll();
      return;
    }

    showLogin();
  }
}

function showLogin() {
  loginView.classList.remove('hidden');
  appView.classList.add('hidden');
  loginForm.reset();
  loginError.textContent = '';
}

function showApp() {
  loginView.classList.add('hidden');
  appView.classList.remove('hidden');
  document.getElementById('currentUserName').textContent = state.user?.name || '-';
  document.getElementById('currentUserRole').textContent = state.user?.role || '-';
  updateLiveDateTime();
  setInterval(updateLiveDateTime, 1000);
  renderSection('dashboardSection');
  refreshAll();
}

function renderSection(sectionId) {
  sections.forEach(section => section.classList.toggle('active', section.id === sectionId));
  menuItems.forEach(item => item.classList.toggle('active', item.dataset.section === sectionId));
  const activeButton = menuItems.find(item => item.dataset.section === sectionId);
  sectionTitle.textContent = activeButton?.textContent || 'Nexus';
}

function createStatCard(label, value, hint) {
  return `
    <article class="stat-card">
      <span>${label}</span>
      <strong>${value}</strong>
      <small>${hint}</small>
    </article>
  `;
}

function renderDashboardSummary(summary) {
  document.getElementById('statsGrid').innerHTML = [
    createStatCard('Total de unidades', summary.total, 'Inventario general'),
    createStatCard('Disponibles', summary.available, 'Listas para venta'),
    createStatCard('En taller', summary.workshop, 'Revisión o reacondicionamiento'),
    createStatCard('Apartados', summary.reserved, 'Unidades bloqueadas'),
    createStatCard('Vendidos', summary.sold, 'Cierres registrados'),
    createStatCard('Score promedio', `${summary.avgScore}/100`, 'Condición global'),
    createStatCard('Valor inventario', currency(summary.inventoryValue), 'Precio potencial de venta')
  ].join('');
}

function renderActivity(activity) {
  const html = activity.map(item => `
    <article class="activity-item">
      <strong>${item.description}</strong>
      <span>${item.user} · ${formatDateTime(item.timestamp)}</span>
    </article>
  `).join('');

  document.getElementById('activityList').innerHTML = html || '<p>No hay movimientos recientes.</p>';
}

function renderChart(distribution) {
  const entries = Object.entries(distribution);
  if (!entries.length) {
    document.getElementById('statusChart').style.background = '#0f1432';
    document.getElementById('statusLegend').innerHTML = '<p>Sin datos.</p>';
    return;
  }

  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  let current = 0;

  const segments = entries.map(([label, value], index) => {
    const start = (current / total) * 360;
    current += value;
    const end = (current / total) * 360;
    return `${palette[index % palette.length]} ${start}deg ${end}deg`;
  });

  document.getElementById('statusChart').style.background = `conic-gradient(${segments.join(', ')})`;

  document.getElementById('statusLegend').innerHTML = entries.map(([label, value], index) => `
    <div class="legend-item">
      <div class="legend-item-left">
        <span class="legend-dot" style="background:${palette[index % palette.length]}"></span>
        <strong>${label}</strong>
      </div>
      <span>${value}</span>
    </div>
  `).join('');
}

function fillBrandFilter(vehicles) {
  const brands = [...new Set(vehicles.map(vehicle => vehicle.brand))].sort();
  brandFilter.innerHTML = '<option value="">Todas las marcas</option>' + brands.map(brand => `<option>${brand}</option>`).join('');
}

function badge(status) {
  const safeClass = `status-${String(status).toLowerCase().replace(/\s+/g, '-')}`;
  return `<span class="badge ${safeClass}">${status}</span>`;
}

function renderVehicleTable(vehicles) {
  vehicleTableBody.innerHTML = vehicles.map(vehicle => `
    <tr>
      <td>${vehicle.id}</td>
      <td>
        <div class="vehicle-name">
          <strong>${vehicle.brand} ${vehicle.model}</strong>
          <span>${vehicle.version || 'Sin versión'} · ${vehicle.colorExterior || 'Sin color'}</span>
        </div>
      </td>
      <td>${vehicle.plate}</td>
      <td>${vehicle.year}</td>
      <td>${vehicle.transmission || '-'}</td>
      <td>${currency(vehicle.salePrice)}</td>
      <td>${badge(vehicle.status)}</td>
      <td>${vehicle.branch || '-'}</td>
      <td>
        <div class="row-actions">
          <button class="action-btn" data-action="view" data-id="${vehicle.id}">Ver</button>
          <button class="action-btn" data-action="edit" data-id="${vehicle.id}">Editar</button>
          <button class="action-btn" data-action="toggle-status" data-id="${vehicle.id}">Cambiar estatus</button>
        </div>
      </td>
    </tr>
  `).join('');

  [...document.querySelectorAll('.action-btn')].forEach(button => {
    button.addEventListener('click', onRowAction);
  });
}

function populateForm(vehicle = null) {
  state.editingVehicleId = vehicle?.id || null;
  formTitle.textContent = vehicle ? `Editar vehículo ${vehicle.id}` : 'Registrar vehículo';
  document.getElementById('vehicleId').value = vehicle?.id || '';

  [
    'brand','model','version','year','plate','vin','engineNumber','colorExterior','colorInterior',
    'transmission','fuel','engine','cylinders','doors','bodyType','traction','mileage','passengerCapacity',
    'mechanicalStatus','aestheticStatus','legalStatus','insuranceProvider','insuranceExpiry',
    'purchasePrice','reconditioningCost','salePrice','minimumPrice','branch','lotLocation','conditionTag',
    'status','origin','previousOwners','score','entryDate','notes'
  ].forEach(field => {
    const element = document.getElementById(field);
    element.value = vehicle?.[field] ?? '';
  });

  formMessage.textContent = '';
}

function resetForm() {
  state.editingVehicleId = null;
  vehicleForm.reset();
  document.getElementById('vehicleId').value = '';
  formTitle.textContent = 'Registrar vehículo';
  formMessage.textContent = '';
}

function getFormPayload() {
  const payload = {};
  [
    'brand','model','version','year','plate','vin','engineNumber','colorExterior','colorInterior',
    'transmission','fuel','engine','cylinders','doors','bodyType','traction','mileage','passengerCapacity',
    'mechanicalStatus','aestheticStatus','legalStatus','insuranceProvider','insuranceExpiry',
    'purchasePrice','reconditioningCost','salePrice','minimumPrice','branch','lotLocation','conditionTag',
    'status','origin','previousOwners','score','entryDate','notes'
  ].forEach(field => {
    payload[field] = document.getElementById(field).value;
  });

  return payload;
}

function vehicleDetailTemplate(vehicle) {
  const fields = [
    ['Código', vehicle.id],
    ['Marca', vehicle.brand],
    ['Modelo', vehicle.model],
    ['Versión', vehicle.version],
    ['Año', vehicle.year],
    ['Placa', vehicle.plate],
    ['VIN', vehicle.vin],
    ['Motor', vehicle.engine],
    ['Transmisión', vehicle.transmission],
    ['Combustible', vehicle.fuel],
    ['Kilometraje', vehicle.mileage],
    ['Estado mecánico', vehicle.mechanicalStatus],
    ['Estado estético', vehicle.aestheticStatus],
    ['Estado legal', vehicle.legalStatus],
    ['Aseguradora', vehicle.insuranceProvider],
    ['Vigencia seguro', vehicle.insuranceExpiry],
    ['Precio compra', currency(vehicle.purchasePrice)],
    ['Precio venta', currency(vehicle.salePrice)],
    ['Margen estimado', currency(vehicle.estimatedMargin)],
    ['Sucursal', vehicle.branch],
    ['Ubicación', vehicle.lotLocation],
    ['Clasificación', vehicle.conditionTag],
    ['Score', `${vehicle.score || 0}/100`],
    ['Estatus', vehicle.status],
    ['Origen', vehicle.origin],
    ['Propietarios previos', vehicle.previousOwners]
  ];

  return `
    <div class="modal-grid">
      ${fields.map(([label, value]) => `
        <div class="detail-item">
          <span>${label}</span>
          <strong>${value || '-'}</strong>
        </div>
      `).join('')}
    </div>
    <div class="detail-item" style="margin-top:14px">
      <span>Notas</span>
      <strong>${vehicle.notes || 'Sin observaciones.'}</strong>
    </div>
  `;
}

function openModal(content) {
  document.getElementById('modalBody').innerHTML = content;
  document.getElementById('vehicleModal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('vehicleModal').classList.add('hidden');
}

async function loadDashboard() {
  const [summaryPayload, activityPayload, distributionPayload] = await Promise.all([
    api('/api/dashboard/summary'),
    api('/api/dashboard/activity'),
    api('/api/dashboard/status-distribution')
  ]);

  renderDashboardSummary(summaryPayload.data);
  renderActivity(activityPayload.data);
  renderChart(distributionPayload.data);
}

async function loadVehicles() {
  const params = new URLSearchParams({
    search: searchInput.value.trim(),
    status: statusFilter.value,
    brand: brandFilter.value
  });

  const payload = await api(`/api/vehicles?${params.toString()}`);
  state.vehicles = payload.data;
  renderVehicleTable(payload.data);

  const allVehicles = await api('/api/vehicles');
  fillBrandFilter(allVehicles.data);
}

async function loadReports() {
  const payload = await api('/api/reports/overview');
  const { summary, topBrands, recentEntries, projectedMargin } = payload.data;

  document.getElementById('reportsSummary').innerHTML = [
    createStatCard('Valor de inventario', currency(summary.inventoryValue), 'Potencial bruto'),
    createStatCard('Margen proyectado', currency(projectedMargin), 'Inventario activo'),
    createStatCard('Disponibles', summary.available, 'Unidades operables'),
    createStatCard('Vendidos', summary.sold, 'Cierres registrados')
  ].join('');

  document.getElementById('topBrands').innerHTML = topBrands.map(item => `
    <article class="list-item">
      <strong>${item.brand}</strong>
      <span>${item.units} unidades · ${currency(item.value)}</span>
    </article>
  `).join('');

  document.getElementById('recentEntries').innerHTML = recentEntries.map(item => `
    <article class="list-item">
      <strong>${item.brand} ${item.model}</strong>
      <span>${item.id} · Ingreso ${item.entryDate}</span>
    </article>
  `).join('');
}

async function refreshAll() {
  try {
    await Promise.all([loadDashboard(), loadVehicles(), loadReports()]);
  } catch (error) {
    if (error.message.includes('Autenticación')) {
      showLogin();
    }
  }
}

async function onRowAction(event) {
  const { action, id } = event.currentTarget.dataset;
  const vehicle = state.vehicles.find(item => item.id === id);

  if (!vehicle) return;

  if (action === 'view') {
    openModal(vehicleDetailTemplate(vehicle));
    return;
  }

  if (action === 'edit') {
    populateForm(vehicle);
    renderSection('formSection');
    return;
  }

  if (action === 'toggle-status') {
    const nextStatus = prompt('Nuevo estatus (Disponible, Apartado, En taller, Vendido):', vehicle.status);
    if (!nextStatus) return;

    try {
      await api(`/api/vehicles/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus })
      });
      await refreshAll();
    } catch (error) {
      alert(error.message);
    }
  }
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  loginError.textContent = '';

  try {
    await login(
      document.getElementById('username').value.trim(),
      document.getElementById('password').value
    );
    showApp();
  } catch (error) {
    loginError.textContent = error.message;
  }
});

vehicleForm.addEventListener('submit', async event => {
  event.preventDefault();
  formMessage.textContent = '';

  try {
    const payload = getFormPayload();
    if (state.editingVehicleId) {
      await api(`/api/vehicles/${state.editingVehicleId}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      formMessage.textContent = 'Vehículo actualizado correctamente.';
    } else {
      await api('/api/vehicles', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      formMessage.textContent = 'Vehículo registrado correctamente.';
    }

    resetForm();
    await refreshAll();
    renderSection('inventorySection');
  } catch (error) {
    formMessage.textContent = error.message;
  }
});

document.getElementById('resetFormButton').addEventListener('click', resetForm);
document.getElementById('logoutButton').addEventListener('click', logout);
document.getElementById('closeModalButton').addEventListener('click', closeModal);
document.getElementById('vehicleModal').addEventListener('click', event => {
  if (event.target.id === 'vehicleModal') closeModal();
});

menuItems.forEach(item => {
  item.addEventListener('click', () => renderSection(item.dataset.section));
});

document.getElementById('newVehicleButton').addEventListener('click', () => {
  resetForm();
  renderSection('formSection');
});

[searchInput, statusFilter, brandFilter].forEach(control => {
  control.addEventListener('input', loadVehicles);
  control.addEventListener('change', loadVehicles);
});

(async function init() {
  updateLiveDateTime();
  if (PUBLIC_MODE) {
    if (!state.token || state.user?.id !== 'public') {
      setAuth('public', { id: 'public', name: 'Usuario público', role: 'Visitante' });
    }
    showApp();
    return;
  }

  if (!state.token) {
    showLogin();
    return;
  }

  try {
    const payload = await api('/api/auth/me');
    setAuth(state.token, payload.user);
    showApp();
  } catch (_) {
    clearAuth();
    showLogin();
  }
})();
