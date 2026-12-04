# Auth Assessment

Sign up / sign in module. Frontend: React + TypeScript. Backend: NestJS + MongoDB.
Sessions are opaque server-side sessions in a hardened cookie (ADR-003).

> Status: backend API layers are implemented. The Phase 4 HTTP E2E suite has been added but must
> still pass on the project checkout. Frontend, Postman collection and full Docker stack remain planned.

## Requirements

Node.js 20.19.0 (current repository baseline, pinned in `.nvmrc`), npm 10+, Docker (for the local MongoDB).

## Quick start

```bash
npm ci
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
npm run db:up        # MongoDB 7 on 127.0.0.1:27017 (waits until healthy)
npm run dev          # API on http://localhost:3000
```

- Swagger UI: http://localhost:3000/api/docs (Development only; set `SWAGGER_ENABLED=true`). Production startup rejects this setting.
- Health: `GET http://localhost:3000/api/v1/health`

State-changing requests must carry an allowed `Origin` header (see `CORS_ORIGINS`):

```bash
curl -i -X POST http://localhost:3000/api/v1/auth/signup \
  -H 'Content-Type: application/json' -H 'Origin: http://localhost:5173' \
  -d '{"email":"user@example.com","name":"Abdallah","password":"abcdef1!"}'
```

## Scripts

| Command                                       | Purpose                                                                   |
| --------------------------------------------- | ------------------------------------------------------------------------- |
| `npm run db:up` / `db:down` / `db:reset`      | Start / stop / wipe the local MongoDB                                     |
| `npm run db:logs`                             | Follow MongoDB logs                                                       |
| `npm run dev`                                 | API in watch mode                                                         |
| `npm run lint` / `format:check` / `typecheck` | Quality gates                                                             |
| `npm test`                                    | Unit + repository integration tests (in-memory MongoDB; no Docker needed) |
| `npm run test:e2e`                            | HTTP E2E suite against NestJS + an isolated in-memory MongoDB             |
| `npm run build`                               | Production build                                                          |

## Repository layout

```text
backend/        NestJS API
frontend/       React SPA (planned; not implemented yet)
docs/           requirements, architecture, security, privacy, ADRs
test-fixtures/  validation cases shared by frontend and backend tests
AI.md           how AI was used (mandatory)
```

## Conventions

- Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Definition of Done: `docs/engineering-standards.md`.
- Decisions: `docs/decisions/`.
