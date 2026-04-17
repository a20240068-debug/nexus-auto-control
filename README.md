# Nexus Auto Control

Sistema web administrativo para gestion de inventario vehicular con frontend y API en el mismo proyecto.

## Lo que incluye

- Dashboard con KPIs y actividad reciente.
- Inventario vehicular con filtros.
- CRUD de vehiculos.
- Login opcional por token.
- API REST lista para publicarse.
- Soporte para PostgreSQL por `DATABASE_URL`.
- Seed automatico de datos iniciales al arrancar con base vacia.

## Credenciales

- Usuario: `admin`
- Contrasena: `Admin123*`

## Ejecutar local

1. Instala dependencias:

```bash
npm install
```

2. Inicia la app:

```bash
npm start
```

3. Abre:

- `http://localhost:3000/`
- `http://localhost:3000/api`

## Variables de entorno

- `PORT`: puerto del servidor.
- `HOST`: host de enlace.
- `CORS_ORIGIN`: origen permitido.
- `REQUIRE_AUTH`: activa o desactiva autenticacion.
- `DATABASE_URL`: activa modo PostgreSQL.
- `DATABASE_SSL`: controla SSL para PostgreSQL.
- `DATA_DIR`: carpeta de datos para modo JSON.

## Endpoints principales

- `GET /api`
- `GET /api/health`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/dashboard/summary`
- `GET /api/dashboard/activity`
- `GET /api/dashboard/status-distribution`
- `GET /api/vehicles`
- `GET /api/vehicles/:id`
- `POST /api/vehicles`
- `PUT /api/vehicles/:id`
- `DELETE /api/vehicles/:id`
- `PATCH /api/vehicles/:id/status`
- `GET /api/reports/overview`

## Documentacion

- API: `docs/API.md`
- Publicacion: `docs/DEPLOY.md`
- Requerimientos: `docs/REQUIREMENTS.md`
- Variables base: `.env.example`

## Railway

El proyecto ya viene preparado para Railway con:

- `railway.json`
- `Dockerfile`
- inicializacion automatica de base de datos

## Pruebas rapidas

- Probador web: `public/api-consumer.html`
- Postman: `public/postman/`
