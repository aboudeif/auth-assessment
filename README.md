# Auth Assessment

A full-stack sign-up / sign-in assessment built with a React + TypeScript frontend and a NestJS + MongoDB backend. Authentication uses opaque server-side sessions in an HttpOnly cookie; the browser never stores or reads the raw session token.

## Runtime requirements

- Node.js `24.23.0` (pinned in `.nvmrc`; root and workspace `engines` plus `.npmrc` enforce the supported Node range)
- npm `10.0.0` or newer
- Docker Engine with Docker Compose v2 for MongoDB and the local full-stack runtime

```bash
nvm install
nvm use
node -v
npm -v
npm ci
```

The lockfile is committed. `npm ci` installs the exact dependency tree represented by `package-lock.json`.

## Local setup

### Direct development from WSL/host

Create the backend and frontend local environment files only when they do not already exist:

```bash
cp -n backend/.env.example backend/.env
cp -n frontend/.env.example frontend/.env
```

The frontend example includes `VITE_API_BASE_URL`, `VITE_API_TIMEOUT_MS`, and the development-only `DEV_API_PROXY_TARGET`. Never put secrets in `VITE_*` variables. The proxy target is intentionally not prefixed with `VITE_` and is not exposed to browser code. The backend allowlist must include `http://localhost:5173`; keep the hostname consistent.

Start the repository's MongoDB-only development service (skip this when the existing `auth-assessment-mongo` container is already running):

```bash
npm run db:up
```

Run `npm run dev` and `npm run dev:frontend` in separate terminals, then open `http://localhost:5173`. Stop the frontend and backend processes before stopping MongoDB with `npm run db:down`. This command does not remove the MongoDB data volume.

### Full-stack Docker runtime (reuse the existing MongoDB)

The full-stack runtime is split deliberately: the root `docker-compose.yml` provides the MongoDB-only service, while `compose.app.yml` starts only the API and web containers. The app Compose file attaches to the existing external Docker network `auth-assessment_default`; it does **not** define another MongoDB service or database volume.

Before starting the application containers, confirm that the existing database container and network are available:

```bash
docker ps --filter name=auth-assessment-mongo
docker network inspect auth-assessment_default --format '{{.Name}}'
```

If MongoDB is not running in a fresh local environment, start the MongoDB-only service once with `npm run db:up`. Do not run a database reset or remove its volume. The API connects to the existing MongoDB service using Docker's internal service DNS at `mongodb://mongo:27017/auth_assessment`.

Validate the app Compose configuration and start the API and web containers:

```bash
docker compose -f compose.app.yml config --quiet &&
docker compose -f compose.app.yml up -d --build &&
docker compose -f compose.app.yml ps
```

Open `http://localhost:8080`. Check the API health endpoint:

```bash
curl -i http://localhost:8080/api/v1/health
```

The expected successful response is HTTP `200` with `{"status":"ok"}`.

View application logs:

```bash
docker compose -f compose.app.yml logs --tail=100 api web
```

Stop only the API and web containers:

```bash
docker compose -f compose.app.yml down
```

This command leaves the existing MongoDB container, its data volume, and the external `auth-assessment_default` network untouched. Do not use `docker compose down -v` or `docker volume rm` for this setup. The app-only Compose configuration binds the web app to `127.0.0.1:8080` and is intended for local HTTP testing, not direct public-internet deployment. It uses development cookie settings (`COOKIE_SECURE=false`); production deployment requires HTTPS and production-safe cookie and origin settings. See [Docker deployment guide](DOCKER-DEPLOYMENT.md) before changing the proxy topology or production settings.

## Verification commands

Run the relevant checks from the repository root:

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
npm run postman:verify
npm run postman:lint
npm run postman:test:core
```

`npm test` runs backend and frontend workspace tests. `npm run build` builds both workspaces. `postman:test:core` runs only the safe core folder; rate-limit folders are intentionally separated and should be run only in an isolated test environment. Do not claim a check passed until its output confirms success.

## Repository structure

```text
backend/        NestJS API, modular monolith and session-based authentication
frontend/       React SPA, authentication flows, protected routes and localization-ready UI
docs/           technical requirements, architecture, security, privacy, ADRs and developer guides
deploy/         Nginx configuration and MongoDB initialization scripts
postman/        Postman Native Git Collection Format v3 YAML resources
scripts/        OpenAPI export and Postman validation/test helpers
test-fixtures/  credential policy cases shared by backend and frontend tests
AI.md           AI-assistance disclosure for assessment submission
```

## Architecture and key decisions

- Modular Monolith with Pragmatic Clean Architecture.
- Opaque session tokens: 32 random bytes; only SHA-256 verifiers are stored in MongoDB.
- Session state is restored from `GET /api/v1/auth/me`; the cookie is HttpOnly, SameSite Strict and host-only.
- Frontend server state is managed by TanStack Query. There is no duplicate authentication context or browser token storage.
- Frontend and backend validate the credential policy independently against the same `test-fixtures/password-policy-cases.json` test contract.
- Vite proxy and the full-stack Nginx deployment preserve the same-origin `/api` path.
- English is the only active locale for this assessment. i18next resources and locale metadata are centralized so future languages can be added without feature-specific code changes.

## API contract and Postman

- API base path: `/api/v1`.
- OpenAPI snapshot: `docs/api/openapi.json` (regenerate from the running NestJS Swagger document with `npm run openapi:export`).
- Postman v3 Native Git collection: `postman/collections/auth-assessment-api/`.
- Postman v2.1 JSON interchange export: `docs/postman/auth-api.collection.json`.
- Safe local environment example: `docs/postman/local.environment.example.json`.

## Project documentation

- [Complete technical requirements (revision 1.2)](docs/technical-requirements.md)
- [Requirements overview](docs/requirements.md)
- [Architecture](docs/architecture.md)
- [Security](docs/security.md)
- [Backend developer guide](backend/README.md)
- [Frontend developer guide](frontend/README.md)
- [Browser acceptance checklist](docs/frontend-acceptance.md)
- [Postman verification guide](docs/postman/README.md)
- [Docker deployment guide](DOCKER-DEPLOYMENT.md)
- [Runtime and deployment notes](docs/runtime-and-deployment.md)
- [Phase 7 application notes](Apply-Phase-7.md)

A GitHub Actions workflow is configured for quality, HTTP E2E, container, OpenAPI, and Postman verification gates; it still needs a successful run in the repository's GitHub environment. The manual browser matrix in `docs/frontend-acceptance.md` still requires a real browser/device check before it can be marked complete.
