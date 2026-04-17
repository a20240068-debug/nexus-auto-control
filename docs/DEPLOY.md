# Publicacion en GitHub y Railway

## Objetivo

Publicar:

- la pagina web,
- la API,
- y una base de datos PostgreSQL con informacion inicial.

## Lo que ya hace este proyecto

- Usa `PostgreSQL` si existe `DATABASE_URL`.
- Si la base esta vacia, crea tablas y carga datos desde `data/*.json`.
- Expone CRUD completo para vehiculos:
  - `GET`
  - `POST`
  - `PUT`
  - `DELETE`
- Sirve frontend y API desde el mismo deploy.

## Requisitos

- Cuenta de GitHub activa.
- Cuenta de Railway activa.
- Un proyecto de Railway con servicio web Node.
- Una base PostgreSQL agregada al proyecto de Railway.

## Variables de entorno para Railway

- `PORT=3000`
- `HOST=0.0.0.0`
- `CORS_ORIGIN=*`
- `REQUIRE_AUTH=false`
- `DATABASE_URL` la inyecta Railway al agregar PostgreSQL
- `DATABASE_SSL=false` o `true` segun la conexion que uses

## Flujo recomendado

### 1. Subir a GitHub

1. Crear repositorio en GitHub.
2. Hacer push de esta carpeta.

### 2. Crear proyecto en Railway

1. Crear proyecto nuevo.
2. Conectar el repositorio de GitHub.
3. Agregar una base `PostgreSQL`.
4. Confirmar que exista `DATABASE_URL`.
5. Desplegar.

## Resultado esperado

Una vez publicado, debes tener:

- pagina: `https://tu-app.railway.app/`
- catalogo API: `https://tu-app.railway.app/api`
- health: `https://tu-app.railway.app/api/health`
- consumer web: `https://tu-app.railway.app/api-consumer.html`

## Entrega para tu maestro

Dale:

- URL principal del sitio.
- Base URL de la API.
- Documento `docs/API.md`.
- Si ocupa pruebas rapidas, la coleccion Postman.

## Publicacion temporal local

Si necesitas una demo temporal mientras sale Railway:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\publish-demo.ps1
```
