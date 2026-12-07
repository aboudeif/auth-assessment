# Runtime and deployment

This repository now has two deliberately separate Docker workflows. Both use the same application source, but only the full-stack workflow uses MongoDB authentication and the Nginx same-origin entry point.

## 1. Direct host/WSL development

This keeps the lightweight MongoDB-only workflow used by the backend `.env` example:

```bash
npm run db:up
cp -n backend/.env.example backend/.env
cp -n frontend/.env.example frontend/.env
npm run dev
```

In another terminal:

```bash
npm run dev:frontend
```

Open `http://localhost:5173`. The MongoDB-only service binds to `127.0.0.1`; it is not intended to be exposed to a network. Stop it with `npm run db:down`.

The database authenticates: `npm run db:up` creates a root administrator and a least-privilege application user (see `docker-compose.db.yml`). The backend connects as the application user with the credentials in `backend/.env` (copied from `backend/.env.example`); keep them in sync with the values the database container was created with (the repository-root `.env`, or the dev-only defaults when no root `.env` exists). The users are created only when MongoDB initializes a fresh data directory, so if you already have a database volume from before authentication was enabled, run `npm run db:reset` once to recreate it (this deletes the local development data).

## 2. Full-stack Docker Compose

From the repository root:

```bash
cp -n .env.example .env
# Edit the local-only Mongo root and application passwords in .env.
docker compose config --quiet
docker compose up --build -d --wait
```

Open `http://localhost:8080` (or the configured `APP_PORT`). The browser talks only to the Nginx origin; Nginx serves the SPA and forwards `/api/` to NestJS without changing the path. The API and MongoDB are internal Compose services. MongoDB has no published host port in this stack.

Inside the container Nginx listens on port 8080 and runs as the non-root `nginx` user; `GET /healthz` answers `ok` and is the Compose health check for the `web` service.

Useful commands:

```bash
docker compose ps
docker compose logs -f api web mongo
docker compose down
```

`docker compose down -v` deletes the full-stack MongoDB volume and all data stored in it. Use it only when an intentional destructive reset is required.

The full-stack database initializes two users on its first empty-volume startup: a root administrator in the `admin` authentication database and a separate application user with `readWrite` access only to `MONGO_DATABASE`. The API connects as the limited application user, not as root. The init script runs only when MongoDB initializes a fresh data directory; changing credentials in `.env` does not rotate users in an existing volume. For a throwaway assessment database, `docker compose down -v` followed by `docker compose up --build -d --wait` reinitializes it, but destroys all data.

For the URI assembled by Compose, keep `MONGO_APP_PASSWORD` URL-safe (letters, digits, `_`, `-`). If using other characters, percent-encode username/password components before putting them in a MongoDB URI. The values in `.env.example` are local placeholders, not production secrets.

### Same-origin and trusted proxy

The Compose API sets `TRUST_PROXY_HOPS=1` because one Nginx proxy sits directly in front of it. Nginx forwards `Host`, `Origin`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Host`, `X-Forwarded-Proto`, `X-Forwarded-Port`, and a request ID. Do not increase the hop count unless the actual trusted proxy chain changes. Never trust arbitrary client-supplied forwarded headers by setting a larger value without mapping the topology.

The SPA response receives a restrictive Content Security Policy plus clickjacking, MIME-sniffing, referrer, and permissions headers. API responses retain the backend Helmet policy. Swagger is disabled by default in the local full-stack environment; set `SWAGGER_ENABLED=true` only when regenerating the checked-in OpenAPI document, then switch it back off.

## 3. Production HTTPS boundary

The included Compose stack is a local HTTP demonstration, not a production deployment profile. A production deployment must terminate TLS at a trusted reverse proxy/load balancer, serve the frontend and API from the same HTTPS origin, and set at minimum:

- `NODE_ENV=production`
- `SWAGGER_ENABLED=false`
- `COOKIE_NAME=__Host-sid`
- `COOKIE_SECURE=true`
- `CORS_ORIGINS=https://<your-application-host>`
- `TRUST_PROXY_HOPS` to the exact number of trusted proxies in front of the NestJS process
- authenticated MongoDB credentials and a least-privilege application account

The backend refuses production startup if Swagger is enabled, the cookie is not Secure/`__Host-`, or an allowlisted origin is not HTTPS. Do not expose MongoDB on a public interface. Inject real credentials using a deployment secret manager or Docker/Kubernetes secrets; never commit them or bake them into an image. Configure certificates, TLS renewal, backups, monitoring, and network policy in the hosting environment. The local `deploy/nginx/default.conf` listens on HTTP port 8080 and must not be treated as the production TLS configuration.

## 4. Container architecture

- `backend/Dockerfile` builds NestJS with the pinned Node 24.23.0 image and installs only backend production dependencies in the runtime stage.
- `frontend/Dockerfile` builds Vite assets and serves the output through Nginx (`nginx:1.29-alpine`), running as the non-root `nginx` user on port 8080.
- `deploy/nginx/default.conf` is the single Nginx configuration shipped in the image. It preserves `/api` paths, forwards proxy metadata, serves SPA history fallback, answers `/healthz`, enforces the 10 KiB body limit (oversized bodies get the JSON `PAYLOAD_TOO_LARGE` contract, not nginx's HTML error page), and adds browser security headers.
- `deploy/mongo/01-create-app-user.js` creates the least-privilege database user on a fresh full-stack volume.
- `docker-compose.db.yml` and `compose.app.yml` use the same authenticated database user as the full stack for local development; the application user is created only on a fresh database volume.
- Image versions are pinned: `mongo:7.0` in both Compose files and `nginx:1.29-alpine` in `frontend/Dockerfile`.
- `.dockerignore` prevents local `.env` files, dependencies, build output, Git metadata, and archives from entering build contexts.

## 5. CI

The GitHub Actions workflow in `.github/workflows/ci.yml` is the target verification pipeline for this repository. Its gate set is:

- formatting (`prettier --check .`), lint, and type checks;
- backend unit and integration tests, HTTP E2E tests (`npm run test:e2e`), and frontend tests;
- production builds of both workspaces;
- Postman CLI runs of the core, sign-in rate-limit, and sign-up rate-limit folders against the live Compose stack;
- two dependency audit gates: a production-only audit (`npm audit --omit=dev --audit-level=moderate`) and a full audit (`npm audit --audit-level=high`);
- OpenAPI parity between the checked-in `docs/api/openapi.json` and the running API;
- Compose validation of the full-stack, app-only, and database-only files;
- Docker builds of the API and web images, followed by a full-stack Compose health check (`docker compose up --build -d --wait`).

This section describes the target gate set. A gate counts as enforced only once a green workflow run has executed it; until the workflow completes successfully in the target GitHub repository, no gate in this list may be described as passing. The workflow is not considered verified until it completes successfully in the target GitHub repository.
