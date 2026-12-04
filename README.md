# Auth Assessment

Sign up / sign in module. Frontend: React + TypeScript. Backend: NestJS + MongoDB.
Sessions are opaque server-side sessions in a hardened cookie (ADR-003).

> Status: Phase 0 (foundation). Backend and frontend commands are added as each phase lands;
> this file only lists commands that exist.

## Requirements

Node.js 20+, npm 10+, MongoDB (or Docker, added in a later phase).

## Quick start

```bash
npm install
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
npm run lint
npm run format:check
```

## Repository layout

```text
backend/        NestJS API (Phase 1-4)
frontend/       React SPA (Phase 5-6)
docs/           requirements, architecture, security, privacy, ADRs
test-fixtures/  validation cases shared by frontend and backend tests
AI.md           how AI was used (mandatory)
```

## Conventions

- Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Definition of Done: `docs/engineering-standards.md`.
- Decisions: `docs/decisions/`.
