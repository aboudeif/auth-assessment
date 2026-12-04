# Backend

NestJS + MongoDB. The Domain, Application, Infrastructure and HTTP Presentation layers are
implemented (Phases 1–3). Phase 4 introduces HTTP-level end-to-end tests; their local execution
result must be recorded after they run against the current checkout.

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

The E2E suite starts an isolated MongoDB process through `mongodb-memory-server`, boots the real
Nest application pipeline, and exercises the HTTP routes with Supertest. The first run may need to
download the MongoDB binary. The E2E suite injects a controllable Clock so idle and absolute session
expiry can be tested without waiting in real time. It does not replace the repository integration
tests or the Postman collection planned for API-client verification.

Environment variables are documented in `.env.example` and validated at startup. See
`../docs/architecture.md`, `../docs/security.md`, and the accepted ADRs in `../docs/decisions/`.
