# API de Nexus Auto Control

Base URL local:

`http://localhost:3000/api`

Base URL publicada:

`https://tu-app.railway.app/api`

## Requisitos para consumir la API

- La app debe estar publicada.
- Si `REQUIRE_AUTH=false`, puedes consumir la API sin token.
- Si `REQUIRE_AUTH=true`, primero debes hacer login y mandar `Authorization: Bearer <token>`.
- Las peticiones `POST`, `PUT`, `PATCH` y `DELETE` deben usar `Content-Type: application/json`.

## Descubrimiento

### GET `/api`
Devuelve catalogo, entorno, integraciones y lista de endpoints.

### GET `/api/health`
Devuelve estado del servicio y de la base de datos.

## Autenticacion

### POST `/api/auth/login`

Body:

```json
{
  "username": "admin",
  "password": "Admin123*"
}
```

### GET `/api/auth/me`
Devuelve la sesion activa.

### POST `/api/auth/logout`
Cierra la sesion actual.

## CRUD de vehiculos

### GET `/api/vehicles`
Lista de vehiculos.

Filtros soportados:

- `search`
- `status`
- `brand`

Ejemplo:

`GET /api/vehicles?status=Disponible&brand=Chevrolet`

### GET `/api/vehicles/:id`
Devuelve el detalle de una unidad.

Ejemplo:

`GET /api/vehicles/VH-1001`

### POST `/api/vehicles`
Crea una unidad.

Campos obligatorios:

- `brand`
- `model`
- `year`
- `plate`
- `transmission`
- `status`
- `salePrice`

Ejemplo:

```json
{
  "brand": "Toyota",
  "model": "Corolla",
  "version": "XEI",
  "year": 2018,
  "plate": "ABC-123-Z",
  "transmission": "Automatica",
  "status": "Disponible",
  "salePrice": 189900,
  "purchasePrice": 150000,
  "reconditioningCost": 6000,
  "minimumPrice": 180000,
  "branch": "Manzanillo Centro"
}
```

### PUT `/api/vehicles/:id`
Actualiza una unidad completa.

Ejemplo:

```json
{
  "brand": "Toyota",
  "model": "Corolla",
  "version": "XEI Plus",
  "year": 2018,
  "plate": "ABC-123-Z",
  "transmission": "Automatica",
  "status": "Apartado",
  "salePrice": 192900,
  "purchasePrice": 150000,
  "reconditioningCost": 6000,
  "minimumPrice": 181000,
  "branch": "Manzanillo Centro"
}
```

### DELETE `/api/vehicles/:id`
Elimina una unidad.

Ejemplo:

`DELETE /api/vehicles/VH-1007`

### PATCH `/api/vehicles/:id/status`
Actualiza solo el estatus.

```json
{
  "status": "Disponible"
}
```

## Dashboard y reportes

### GET `/api/dashboard/summary`
KPIs principales.

### GET `/api/dashboard/activity`
Actividad reciente.

### GET `/api/dashboard/status-distribution`
Distribucion por estatus.

### GET `/api/reports/overview`
Resumen ejecutivo.

## Respuesta base

Todas las respuestas JSON incluyen `meta` con:

- `service`
- `version`
- `generatedAt`
- `requestId`
- `method`
- `path`
- `statusCode`

## CORS

La API es configurable mediante `CORS_ORIGIN`.

## Pruebas

Puedes probar la API con:

- `public/postman/NexusAutoControl.postman_collection.json`
- `public/postman/NexusAutoControl.local.postman_environment.json`
- `public/api-consumer.html`
