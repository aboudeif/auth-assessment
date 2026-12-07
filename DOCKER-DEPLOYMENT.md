# Docker deployment (reuse the existing MongoDB)

This overlay adds an API container and a static web container. It deliberately
keeps the existing database stack separate.

## Database safety boundary

The existing MongoDB container is expected to remain:

- Container: `auth-assessment-mongo`
- Compose network: `auth-assessment_default`
- Existing database: `auth_assessment`
- Compose service DNS name: `mongo`

`compose.app.yml` contains **no MongoDB service**, **no database volume**, and
**no `.env` file copy step**. It attaches only the `api` and `web` services to
the already-existing external network. The API reaches MongoDB using Docker's
internal DNS, authenticating as the least-privilege application user:

`mongodb://auth_app:<password>@mongo:27017/auth_assessment?authSource=auth_assessment`

The password must match the `MONGO_APP_PASSWORD` the database container was
created with: the value from the repository-root `.env` when one exists,
otherwise the dev-only default `dev-only-change-me-app` (see
`docker-compose.db.yml`). The application user is created only when MongoDB
initializes a fresh data directory; after enabling authentication, an existing
database volume needs `npm run db:reset` before the API can connect (this
deletes the local development data).

The network name `auth-assessment_default` is pinned by `name: auth-assessment`
in `docker-compose.db.yml`, so it does not depend on the checkout directory
name.

Do not replace the existing root `docker-compose.yml` with this file. Do not
run `docker compose down -v`, `docker volume rm`, or any other database
reset command. The only intentional reset is `npm run db:reset` (see above),
which deletes the local development data.

## Preflight (read-only)

Run these from the repository root:

```bash
docker ps --filter name=auth-assessment-mongo
docker network inspect auth-assessment_default --format '{{.Name}}'
```

The first command should show the existing MongoDB container as running; the
second should print `auth-assessment_default`. If either check fails, stop and
inspect the existing database setup before starting the app services.

## Validate and start only the app services

```bash
docker compose -f compose.app.yml config --quiet
docker compose -f compose.app.yml up -d --build
docker compose -f compose.app.yml ps
```

The web container binds only to `127.0.0.1:8080`. Open:

- Web app: <http://localhost:8080>
- Health check: <http://localhost:8080/api/v1/health>

Useful diagnostics:

```bash
docker compose -f compose.app.yml logs --tail=100 api web
docker compose -f compose.app.yml ps
```

To remove only the two application services later:

```bash
docker compose -f compose.app.yml down
```

Because the database network is external and MongoDB is not defined in this
Compose file, this command does not remove the existing database container,
its data volume, or its network.

## Cookie and environment scope

The supplied Compose configuration is for local HTTP testing only. It sets
`NODE_ENV=development`, `COOKIE_SECURE=false`, and `COOKIE_NAME=sid` so the
browser can use the session cookie over `http://localhost:8080`.

Do not expose this local configuration directly to the public internet. A
production deployment must terminate HTTPS and use production-safe values,
including `NODE_ENV=production`, `COOKIE_SECURE=true`, a `COOKIE_NAME` starting
with `__Host-` (for example `__Host-sid`), `SWAGGER_ENABLED=false`, and an
HTTPS `CORS_ORIGINS` value. The backend's production configuration validation
will reject unsafe cookie and origin settings.
