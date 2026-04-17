const { readCollection, writeCollection } = require('../repositories/jsonRepository');
const { registerActivity } = require('./activityService');
const { isDatabaseEnabled, query } = require('../lib/database');

const FILE_NAME = 'vehicles.json';

function normalizeText(value) {
  return String(value || '').trim();
}

function nullableText(value) {
  const normalized = normalizeText(value);
  return normalized || null;
}

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function mapVehicleRecord(record) {
  if (!record) {
    return null;
  }

  if ('engine_number' in record || 'sale_price' in record) {
    return {
      id: record.id,
      brand: record.brand,
      model: record.model,
      version: record.version || '',
      year: toNumber(record.year),
      plate: record.plate,
      vin: record.vin || '',
      engineNumber: record.engine_number || '',
      colorExterior: record.color_exterior || '',
      colorInterior: record.color_interior || '',
      transmission: record.transmission || '',
      fuel: record.fuel || '',
      engine: record.engine || '',
      cylinders: toNumber(record.cylinders),
      doors: toNumber(record.doors, 4),
      bodyType: record.body_type || '',
      traction: record.traction || '',
      mileage: toNumber(record.mileage),
      passengerCapacity: toNumber(record.passenger_capacity, 5),
      mechanicalStatus: record.mechanical_status || '',
      aestheticStatus: record.aesthetic_status || '',
      legalStatus: record.legal_status || '',
      insuranceProvider: record.insurance_provider || '',
      insuranceExpiry: record.insurance_expiry || '',
      purchasePrice: toNumber(record.purchase_price),
      reconditioningCost: toNumber(record.reconditioning_cost),
      salePrice: toNumber(record.sale_price),
      minimumPrice: toNumber(record.minimum_price),
      estimatedMargin: toNumber(record.estimated_margin),
      branch: record.branch || '',
      lotLocation: record.lot_location || '',
      conditionTag: record.condition_tag || '',
      status: record.status || '',
      origin: record.origin || '',
      previousOwners: toNumber(record.previous_owners),
      score: toNumber(record.score),
      entryDate: record.entry_date || '',
      registeredBy: record.registered_by || '',
      notes: record.notes || ''
    };
  }

  return { ...record };
}

function validateVehicle(payload) {
  const required = ['brand', 'model', 'year', 'plate', 'transmission', 'status', 'salePrice'];
  const missing = required.filter(field => !String(payload[field] ?? '').trim());

  if (missing.length) {
    return `Faltan campos obligatorios: ${missing.join(', ')}`;
  }

  if (Number(payload.year) < 1980 || Number(payload.year) > 2035) {
    return 'El anio del vehiculo no es valido.';
  }

  if (Number(payload.salePrice) <= 0) {
    return 'El precio de venta debe ser mayor a cero.';
  }

  return null;
}

function buildVehiclePayload(payload, currentVehicle = null) {
  const purchasePrice = toNumber(payload.purchasePrice);
  const reconditioningCost = toNumber(payload.reconditioningCost);
  const salePrice = toNumber(payload.salePrice);
  const minimumPrice = toNumber(payload.minimumPrice);
  const estimatedMargin = salePrice - purchasePrice - reconditioningCost;

  return {
    id: currentVehicle?.id || null,
    brand: normalizeText(payload.brand),
    model: normalizeText(payload.model),
    version: normalizeText(payload.version),
    year: toNumber(payload.year),
    plate: normalizeText(payload.plate),
    vin: normalizeText(payload.vin),
    engineNumber: normalizeText(payload.engineNumber),
    colorExterior: normalizeText(payload.colorExterior),
    colorInterior: normalizeText(payload.colorInterior),
    transmission: normalizeText(payload.transmission),
    fuel: normalizeText(payload.fuel),
    engine: normalizeText(payload.engine),
    cylinders: toNumber(payload.cylinders),
    doors: toNumber(payload.doors, 4),
    bodyType: normalizeText(payload.bodyType),
    traction: normalizeText(payload.traction),
    mileage: toNumber(payload.mileage),
    passengerCapacity: toNumber(payload.passengerCapacity, 5),
    mechanicalStatus: normalizeText(payload.mechanicalStatus),
    aestheticStatus: normalizeText(payload.aestheticStatus),
    legalStatus: normalizeText(payload.legalStatus),
    insuranceProvider: normalizeText(payload.insuranceProvider),
    insuranceExpiry: normalizeText(payload.insuranceExpiry),
    purchasePrice,
    reconditioningCost,
    salePrice,
    minimumPrice,
    estimatedMargin,
    branch: normalizeText(payload.branch),
    lotLocation: normalizeText(payload.lotLocation),
    conditionTag: normalizeText(payload.conditionTag),
    status: normalizeText(payload.status),
    origin: normalizeText(payload.origin),
    previousOwners: toNumber(payload.previousOwners),
    score: toNumber(payload.score),
    entryDate: normalizeText(payload.entryDate || new Date().toISOString().split('T')[0]),
    registeredBy: currentVehicle?.registeredBy || normalizeText(payload.registeredBy) || 'Administrador Nexus',
    notes: normalizeText(payload.notes)
  };
}

async function createInternalId() {
  if (isDatabaseEnabled()) {
    const { rows } = await query(`
      SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM 4) AS INTEGER)), 1000) AS max_id
      FROM vehicles
      WHERE id LIKE 'VH-%'
    `);

    return `VH-${String(Number(rows[0].max_id) + 1).padStart(4, '0')}`;
  }

  const vehicles = readCollection(FILE_NAME);
  const nextNumeric = vehicles.length
    ? Math.max(...vehicles.map(vehicle => Number(String(vehicle.id).replace('VH-', '')) || 0)) + 1
    : 1001;

  return `VH-${String(nextNumeric).padStart(4, '0')}`;
}

async function listVehicles(filters = {}) {
  if (isDatabaseEnabled()) {
    const { rows } = await query(`
      SELECT *
      FROM vehicles
      WHERE ($1 = '' OR CONCAT_WS(' ', id, brand, model, COALESCE(version, ''), COALESCE(plate, ''), COALESCE(branch, '')) ILIKE '%' || $1 || '%')
        AND ($2 = '' OR status = $2)
        AND ($3 = '' OR brand = $3)
      ORDER BY id
    `, [
      normalizeText(filters.search),
      normalizeText(filters.status),
      normalizeText(filters.brand)
    ]);

    return rows.map(mapVehicleRecord);
  }

  const vehicles = readCollection(FILE_NAME);
  return vehicles.filter(vehicle => {
    const matchesSearch = !filters.search ||
      [
        vehicle.id,
        vehicle.brand,
        vehicle.model,
        vehicle.version,
        vehicle.plate,
        vehicle.branch
      ]
        .join(' ')
        .toLowerCase()
        .includes(String(filters.search).toLowerCase());

    const matchesStatus = !filters.status || vehicle.status === filters.status;
    const matchesBrand = !filters.brand || vehicle.brand === filters.brand;

    return matchesSearch && matchesStatus && matchesBrand;
  });
}

async function getVehicleById(id) {
  if (isDatabaseEnabled()) {
    const { rows } = await query('SELECT * FROM vehicles WHERE id = $1 LIMIT 1', [id]);
    return mapVehicleRecord(rows[0] || null);
  }

  const vehicles = readCollection(FILE_NAME);
  return vehicles.find(vehicle => vehicle.id === id) || null;
}

async function createVehicle(payload, userName) {
  const error = validateVehicle(payload);
  if (error) {
    return { error };
  }

  const vehicle = buildVehiclePayload(payload);
  vehicle.id = await createInternalId();

  if (isDatabaseEnabled()) {
    const duplicate = await query(
      'SELECT id FROM vehicles WHERE plate = $1 OR id = $2 LIMIT 1',
      [vehicle.plate, vehicle.id]
    );

    if (duplicate.rows.length) {
      return { error: 'Ya existe una unidad con la misma placa o codigo interno.' };
    }

    const { rows } = await query(`
      INSERT INTO vehicles (
        id, brand, model, version, year, plate, vin, engine_number, color_exterior,
        color_interior, transmission, fuel, engine, cylinders, doors, body_type,
        traction, mileage, passenger_capacity, mechanical_status, aesthetic_status,
        legal_status, insurance_provider, insurance_expiry, purchase_price,
        reconditioning_cost, sale_price, minimum_price, estimated_margin, branch,
        lot_location, condition_tag, status, origin, previous_owners, score,
        entry_date, registered_by, notes
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14, $15, $16,
        $17, $18, $19, $20, $21, $22, $23, $24, $25,
        $26, $27, $28, $29, $30, $31, $32, $33, $34,
        $35, $36, $37, $38, $39
      )
      RETURNING *
    `, [
      vehicle.id,
      vehicle.brand,
      nullableText(vehicle.model),
      nullableText(vehicle.version),
      vehicle.year,
      vehicle.plate,
      nullableText(vehicle.vin),
      nullableText(vehicle.engineNumber),
      nullableText(vehicle.colorExterior),
      nullableText(vehicle.colorInterior),
      vehicle.transmission,
      nullableText(vehicle.fuel),
      nullableText(vehicle.engine),
      vehicle.cylinders,
      vehicle.doors,
      nullableText(vehicle.bodyType),
      nullableText(vehicle.traction),
      vehicle.mileage,
      vehicle.passengerCapacity,
      nullableText(vehicle.mechanicalStatus),
      nullableText(vehicle.aestheticStatus),
      nullableText(vehicle.legalStatus),
      nullableText(vehicle.insuranceProvider),
      nullableText(vehicle.insuranceExpiry),
      vehicle.purchasePrice,
      vehicle.reconditioningCost,
      vehicle.salePrice,
      vehicle.minimumPrice,
      vehicle.estimatedMargin,
      nullableText(vehicle.branch),
      nullableText(vehicle.lotLocation),
      nullableText(vehicle.conditionTag),
      vehicle.status,
      nullableText(vehicle.origin),
      vehicle.previousOwners,
      vehicle.score,
      nullableText(vehicle.entryDate),
      nullableText(vehicle.registeredBy),
      nullableText(vehicle.notes)
    ]);

    const created = mapVehicleRecord(rows[0]);

    await registerActivity(
      'registro',
      `Alta de ${created.brand} ${created.model} en inventario.`,
      userName,
      created.id
    );

    return { vehicle: created };
  }

  const vehicles = readCollection(FILE_NAME);
  const duplicatedPlate = vehicles.some(item => item.plate === vehicle.plate || item.id === vehicle.id);

  if (duplicatedPlate) {
    return { error: 'Ya existe una unidad con la misma placa o codigo interno.' };
  }

  vehicles.push(vehicle);
  writeCollection(FILE_NAME, vehicles);

  await registerActivity(
    'registro',
    `Alta de ${vehicle.brand} ${vehicle.model} en inventario.`,
    userName,
    vehicle.id
  );

  return { vehicle };
}

async function updateVehicle(id, payload, userName) {
  const error = validateVehicle(payload);
  if (error) {
    return { error };
  }

  const currentVehicle = await getVehicleById(id);
  if (!currentVehicle) {
    return { error: 'Vehiculo no encontrado.' };
  }

  const updated = buildVehiclePayload(payload, currentVehicle);
  updated.id = id;

  if (isDatabaseEnabled()) {
    const duplicate = await query(
      'SELECT id FROM vehicles WHERE plate = $1 AND id <> $2 LIMIT 1',
      [updated.plate, id]
    );

    if (duplicate.rows.length) {
      return { error: 'Ya existe una unidad con la misma placa.' };
    }

    const { rows } = await query(`
      UPDATE vehicles
      SET brand = $2,
          model = $3,
          version = $4,
          year = $5,
          plate = $6,
          vin = $7,
          engine_number = $8,
          color_exterior = $9,
          color_interior = $10,
          transmission = $11,
          fuel = $12,
          engine = $13,
          cylinders = $14,
          doors = $15,
          body_type = $16,
          traction = $17,
          mileage = $18,
          passenger_capacity = $19,
          mechanical_status = $20,
          aesthetic_status = $21,
          legal_status = $22,
          insurance_provider = $23,
          insurance_expiry = $24,
          purchase_price = $25,
          reconditioning_cost = $26,
          sale_price = $27,
          minimum_price = $28,
          estimated_margin = $29,
          branch = $30,
          lot_location = $31,
          condition_tag = $32,
          status = $33,
          origin = $34,
          previous_owners = $35,
          score = $36,
          entry_date = $37,
          registered_by = $38,
          notes = $39,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `, [
      id,
      updated.brand,
      updated.model,
      nullableText(updated.version),
      updated.year,
      updated.plate,
      nullableText(updated.vin),
      nullableText(updated.engineNumber),
      nullableText(updated.colorExterior),
      nullableText(updated.colorInterior),
      updated.transmission,
      nullableText(updated.fuel),
      nullableText(updated.engine),
      updated.cylinders,
      updated.doors,
      nullableText(updated.bodyType),
      nullableText(updated.traction),
      updated.mileage,
      updated.passengerCapacity,
      nullableText(updated.mechanicalStatus),
      nullableText(updated.aestheticStatus),
      nullableText(updated.legalStatus),
      nullableText(updated.insuranceProvider),
      nullableText(updated.insuranceExpiry),
      updated.purchasePrice,
      updated.reconditioningCost,
      updated.salePrice,
      updated.minimumPrice,
      updated.estimatedMargin,
      nullableText(updated.branch),
      nullableText(updated.lotLocation),
      nullableText(updated.conditionTag),
      updated.status,
      nullableText(updated.origin),
      updated.previousOwners,
      updated.score,
      nullableText(updated.entryDate),
      nullableText(updated.registeredBy),
      nullableText(updated.notes)
    ]);

    const vehicle = mapVehicleRecord(rows[0]);

    await registerActivity(
      'actualizacion',
      `Se actualizo la unidad ${vehicle.brand} ${vehicle.model}.`,
      userName,
      vehicle.id
    );

    return { vehicle };
  }

  const vehicles = readCollection(FILE_NAME);
  const index = vehicles.findIndex(item => item.id === id);
  vehicles[index] = updated;
  writeCollection(FILE_NAME, vehicles);

  await registerActivity(
    'actualizacion',
    `Se actualizo la unidad ${updated.brand} ${updated.model}.`,
    userName,
    updated.id
  );

  return { vehicle: updated };
}

async function deleteVehicle(id, userName) {
  const currentVehicle = await getVehicleById(id);
  if (!currentVehicle) {
    return { error: 'Vehiculo no encontrado.' };
  }

  if (isDatabaseEnabled()) {
    await query('DELETE FROM vehicles WHERE id = $1', [id]);
  } else {
    const vehicles = readCollection(FILE_NAME);
    const filtered = vehicles.filter(item => item.id !== id);
    writeCollection(FILE_NAME, filtered);
  }

  await registerActivity(
    'eliminacion',
    `Se elimino la unidad ${currentVehicle.brand} ${currentVehicle.model}.`,
    userName,
    currentVehicle.id
  );

  return { vehicle: currentVehicle };
}

async function updateVehicleStatus(id, status, userName) {
  const normalizedStatus = normalizeText(status);
  if (!normalizedStatus) {
    return { error: 'Debes enviar un estatus valido.' };
  }

  const currentVehicle = await getVehicleById(id);
  if (!currentVehicle) {
    return { error: 'Vehiculo no encontrado.' };
  }

  if (isDatabaseEnabled()) {
    const { rows } = await query(`
      UPDATE vehicles
      SET status = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `, [id, normalizedStatus]);

    const vehicle = mapVehicleRecord(rows[0]);

    await registerActivity(
      'estatus',
      `La unidad ${vehicle.brand} ${vehicle.model} cambio a estatus "${vehicle.status}".`,
      userName,
      vehicle.id
    );

    return { vehicle };
  }

  const vehicles = readCollection(FILE_NAME);
  const index = vehicles.findIndex(item => item.id === id);
  vehicles[index].status = normalizedStatus;
  writeCollection(FILE_NAME, vehicles);

  await registerActivity(
    'estatus',
    `La unidad ${vehicles[index].brand} ${vehicles[index].model} cambio a estatus "${vehicles[index].status}".`,
    userName,
    vehicles[index].id
  );

  return { vehicle: vehicles[index] };
}

async function getDashboardSummary() {
  if (isDatabaseEnabled()) {
    const { rows } = await query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'Disponible')::int AS available,
        COUNT(*) FILTER (WHERE status = 'En taller')::int AS workshop,
        COUNT(*) FILTER (WHERE status = 'Vendido')::int AS sold,
        COUNT(*) FILTER (WHERE status = 'Apartado')::int AS reserved,
        COALESCE(SUM(sale_price), 0) AS inventory_value,
        COALESCE(ROUND(AVG(score)), 0) AS avg_score
      FROM vehicles
    `);

    const row = rows[0];
    return {
      total: toNumber(row.total),
      available: toNumber(row.available),
      workshop: toNumber(row.workshop),
      sold: toNumber(row.sold),
      reserved: toNumber(row.reserved),
      inventoryValue: toNumber(row.inventory_value),
      avgScore: toNumber(row.avg_score)
    };
  }

  const vehicles = readCollection(FILE_NAME);
  const total = vehicles.length;
  const available = vehicles.filter(item => item.status === 'Disponible').length;
  const workshop = vehicles.filter(item => item.status === 'En taller').length;
  const sold = vehicles.filter(item => item.status === 'Vendido').length;
  const reserved = vehicles.filter(item => item.status === 'Apartado').length;
  const inventoryValue = vehicles.reduce((sum, item) => sum + Number(item.salePrice || 0), 0);
  const avgScore = vehicles.length
    ? Math.round(vehicles.reduce((sum, item) => sum + Number(item.score || 0), 0) / vehicles.length)
    : 0;

  return {
    total,
    available,
    workshop,
    sold,
    reserved,
    inventoryValue,
    avgScore
  };
}

async function getStatusDistribution() {
  if (isDatabaseEnabled()) {
    const { rows } = await query(`
      SELECT status, COUNT(*)::int AS total
      FROM vehicles
      GROUP BY status
      ORDER BY status
    `);

    return rows.reduce((accumulator, row) => {
      accumulator[row.status] = toNumber(row.total);
      return accumulator;
    }, {});
  }

  const vehicles = readCollection(FILE_NAME);
  return vehicles.reduce((accumulator, item) => {
    accumulator[item.status] = (accumulator[item.status] || 0) + 1;
    return accumulator;
  }, {});
}

async function getReportsOverview() {
  if (isDatabaseEnabled()) {
    const [summary, topBrandsResult, recentEntriesResult, projectedMarginResult] = await Promise.all([
      getDashboardSummary(),
      query(`
        SELECT brand, COUNT(*)::int AS units, COALESCE(SUM(sale_price), 0) AS value
        FROM vehicles
        GROUP BY brand
        ORDER BY units DESC, value DESC
      `),
      query(`
        SELECT *
        FROM vehicles
        ORDER BY entry_date DESC NULLS LAST, id DESC
        LIMIT 5
      `),
      query('SELECT COALESCE(SUM(estimated_margin), 0) AS total FROM vehicles')
    ]);

    return {
      summary,
      topBrands: topBrandsResult.rows.map(row => ({
        brand: row.brand,
        units: toNumber(row.units),
        value: toNumber(row.value)
      })),
      recentEntries: recentEntriesResult.rows.map(mapVehicleRecord),
      projectedMargin: toNumber(projectedMarginResult.rows[0].total)
    };
  }

  const vehicles = readCollection(FILE_NAME);
  const summary = await getDashboardSummary();
  const topBrandsMap = vehicles.reduce((accumulator, item) => {
    const bucket = accumulator[item.brand] || { brand: item.brand, units: 0, value: 0 };
    bucket.units += 1;
    bucket.value += Number(item.salePrice || 0);
    accumulator[item.brand] = bucket;
    return accumulator;
  }, {});

  const topBrands = Object.values(topBrandsMap).sort((a, b) => b.units - a.units || b.value - a.value);
  const recentEntries = vehicles
    .slice()
    .sort((a, b) => new Date(b.entryDate) - new Date(a.entryDate))
    .slice(0, 5);
  const projectedMargin = vehicles.reduce((sum, item) => sum + Number(item.estimatedMargin || 0), 0);

  return {
    summary,
    topBrands,
    recentEntries,
    projectedMargin
  };
}

module.exports = {
  listVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  updateVehicleStatus,
  getDashboardSummary,
  getStatusDistribution,
  getReportsOverview
};
