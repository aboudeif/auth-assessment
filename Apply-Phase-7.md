# Apply Phase 7 — Full-stack runtime and CI

This archive is an **overlay patch**, not a replacement project snapshot. Extract it over the existing repository root. Keep the existing `.git` directory and local `.env` files; the archive does not contain Git metadata or secrets.

## 1. Apply the patch

From the repository root in WSL:

```bash
unzip -o /path/to/auth-assessment-phase7-overlay.zip
```

Do not extract it into a new empty repository. Do not delete `.git`.

## 2. Preserve the current direct-development workflow

The existing MongoDB-only workflow remains available and uses `docker-compose.db.yml`:

```bash
npm run db:up
npm run dev
```

In another terminal:

```bash
npm run dev:frontend
```

Open `http://localhost:5173`. Stop MongoDB with `npm run db:down`. This continues to use the local backend/frontend environment files and the existing development database volume.

## 3. Start the full same-origin Docker stack

Create the root Compose environment file and change both MongoDB passwords before first startup:

```bash
cp -n .env.example .env
```

Use throwaway local values. Keep `MONGO_APP_PASSWORD` URL-safe (letters, digits, underscores, and hyphens) because Compose assembles it into a MongoDB URI. Do not commit `.env`.

Validate and start:

```bash
docker compose config --quiet
docker compose up --build -d --wait
docker compose ps
```

Open `http://localhost:8080` (or the `APP_PORT` configured in `.env`). Browser traffic stays on one origin: Nginx serves the frontend and proxies `/api/` to NestJS. MongoDB is not published to the host; the API connects as a database-scoped application user.

Useful diagnostics:

```bash
docker compose logs --tail=100 mongo api web
```

Stop the stack without deleting data:

```bash
docker compose down
```

**Destructive reset:** `docker compose down -v` removes the full-stack MongoDB volume and its data. Use it only when you intentionally want a fresh assessment database. MongoDB initialization scripts run only when the data directory is first initialized; editing credentials in `.env` does not rotate users in an existing volume.

## 4. Run local verification

Use Node.js `24.23.0` as pinned by `.nvmrc`:

```bash
npm ci
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
npm run postman:verify
npm run postman:lint
```

The Postman results already supplied for the preceding phase were 19/19 Core assertions, 6/6 sign-up rate-limit assertions, and 6/6 sign-in rate-limit assertions. Re-run them after changes that affect these contracts.

## 5. Postman CLI helper for an isolated local stack

The new helper creates a temporary Postman environment file with restrictive permissions and removes it after execution. Supply test-only values through process environment variables; do not put credentials in the collection, Git, or a committed environment file.

```bash
export POSTMAN_BASE_URL=http://localhost:8080
export POSTMAN_NO_COOKIE_BASE_URL=http://127.0.0.1:8080
export POSTMAN_FRONTEND_ORIGIN=http://localhost:8080
export POSTMAN_TEST_NAME='Temporary Test User'
export POSTMAN_TEST_PASSWORD=<redacted>
```

Run one suite at a time:

```bash
npm run postman:test:ci -- core
npm run postman:test:ci -- signup-rate-limit
npm run postman:test:ci -- signin-rate-limit
```

For the full-stack Compose run, use this sequence. Edit the root `.env` value before each corresponding recreate:

1. Set `THROTTLE_LIMIT=20`, then run `docker compose up -d --no-deps --force-recreate --wait api` and execute `npm run postman:test:ci -- core`.
2. Set `THROTTLE_LIMIT=5`, recreate the API with the same Compose command, then execute `npm run postman:test:ci -- signup-rate-limit`.
3. Recreate the API once more (still at `THROTTLE_LIMIT=5`) to clear the in-memory bucket, then execute `npm run postman:test:ci -- signin-rate-limit`.

The Core folder includes more than five requests to both sensitive endpoints, which is why it uses a temporary test-only override. Never commit or deploy that override. The normal `.env.example` baseline remains five requests per 60 seconds.

The GitHub Actions workflow is designed to perform this orchestration against a disposable Compose project: it generates temporary database and test-user credentials and removes the test database volume at the end of the job. That behavior is part of the workflow design; confirm it in the Actions run log before relying on it — the workflow has not yet completed a successful run.

## 6. CI and remaining manual verification

The new workflow is `.github/workflows/ci.yml`. It is designed to run formatting, lint, typecheck, backend unit tests, backend integration tests, backend HTTP E2E tests, frontend tests, the production build, Postman CLI suites against a live disposable Compose stack, the two dependency-audit gates (`npm audit --omit=dev --audit-level=moderate` and `npm audit --audit-level=high`), OpenAPI snapshot parity, Compose configuration validation, and Docker image builds for the API and web services, on pushes and pull requests.

The workflow has **not been proven green merely by being added**. Push the branch to the target GitHub repository, inspect the Actions run, and fix any failures before marking CI complete. The manual responsive/browser matrix in `docs/frontend-acceptance.md` also remains a real-browser task.

The full-stack Compose file is a local HTTP assessment runtime, not a production deployment profile. Production still requires TLS termination, HTTPS cookie settings (`__Host-sid`, `Secure`), production CORS origins, a correctly configured trusted proxy chain, secret management, backups, and operational monitoring. See `docs/runtime-and-deployment.md`.
