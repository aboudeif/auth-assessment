# Backend Developer Guide

The backend is a NestJS + TypeScript API backed by MongoDB through Mongoose. It is organized as a modular monolith with pragmatic Clean Architecture boundaries: Domain, Application, Infrastructure, and HTTP Presentation.

Authentication uses Argon2id password hashing and opaque, server-generated session tokens. Only a SHA-256 verifier is stored in MongoDB; the raw token is delivered through an HttpOnly, SameSite=Strict cookie. Session expiry is enforced by the application guard, while MongoDB TTL cleanup is asynchronous housekeeping.

## Runtime and setup

Use the exact Node.js version pinned at the repository root (`.nvmrc`, currently `24.23.0`). For direct host/WSL development, create `backend/.env` from `backend/.env.example` and start the isolated MongoDB-only service with `npm run db:up`. For the same-origin container runtime, use the root `.env.example` and full-stack Compose instructions in `../docs/runtime-and-deployment.md`.

The backend environment is validated at startup. See `.env.example` for the development defaults and `../docs/technical-requirements.md` for the normative requirements. Never commit a real `.env` file or secrets.

## Commands

Run from the repository root:

```bash
npm run start:dev -w backend
npm run test -w backend
npm run test:unit -w backend
npm run test:int -w backend
npm run test:e2e
npm run typecheck -w backend
npm run build -w backend
```

The E2E suite starts an isolated MongoDB process through `mongodb-memory-server`, boots the real Nest application pipeline, and exercises HTTP routes with Supertest. The first run may need to download the MongoDB binary. A controllable Clock allows idle and absolute session expiry to be tested without waiting in real time.

## API and architecture references

- API base path: `/api/v1`.
- Health endpoint: `/api/v1/health`.
- Development Swagger: `/api/docs` when enabled; it is disabled in production.
- OpenAPI export: `npm run openapi:export` from the repository root.
- Architecture and boundaries: `../docs/architecture.md` and `../docs/decisions/`.
- Security controls and test mapping: `../docs/security.md`.

Test files and scripts are not proof of a passing run. Record actual command output for the current checkout and target Node.js version before submission.
