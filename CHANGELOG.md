# Changelog

All notable project changes are documented here. This project follows Semantic Versioning for releases.

## 0.1.0 — 2026-12-07

### Fixed

- Corrected the README Docker section: the root `docker-compose.yml` is the full authenticated stack, `docker-compose.db.yml` is the MongoDB-only development database, and `compose.app.yml` is an app-only overlay onto a pre-existing unauthenticated database.
- Corrected the CI-gates claims in the README, security guide, and Phase 7 notes to describe the gates the GitHub Actions workflow runs (format, lint, typecheck, unit, integration, HTTP E2E, frontend tests, build, Postman CLI against a live stack, two dependency-audit gates, OpenAPI parity, Compose validation, Docker builds).
- Replaced the committed Postman test password in `postman/environments/auth-assessment-local.environment.yaml` with a placeholder; the value remains in git history and must be rotated if it was ever reused elsewhere.
- Deleted the dead language switcher and the unregistered Arabic translation resource to match the English-only scope; no other file referenced them.
- Added JSDoc for the reusable auth components (`AuthCard`, `AuthFormLayout`, `AuthBrandPanel`) and the route gate (`RouteGate`).
- Added a static fallback `<title>` to `frontend/index.html` and fixed the backend guide's environment-file path (`backend/.env.example`).
- OpenAPI polish via Swagger decorators and the document builder: `GET /auth/me` 200 is described, a global 404 response documents the unknown-route `NOT_FOUND` contract, and the document now lists its servers and tags.

## Unreleased

### Added

- Full authenticated Docker Compose runtime with Nginx same-origin routing, MongoDB initialization, a database-scoped application user, service health checks, and separate direct-development MongoDB Compose configuration.
- GitHub Actions CI workflow for quality gates, tests, builds, dependency audits, full-stack health checks, OpenAPI parity, and Postman CLI suites.
- Temporary Postman CI runner that creates a permission-restricted ephemeral environment file and removes it after each selected folder run.
- Runtime/deployment guide and Phase 7 application instructions.

- Complete React frontend: sign-up, sign-in, Remember me, protected welcome page, session restoration and sign-out.
- Shared same-origin Fetch client with credentials, timeout handling and stable API error normalization.
- TanStack Query current-user state sourced from `/api/v1/auth/me`.
- React Hook Form + Zod validation with parity tests using the shared backend credential fixtures.
- English-only active i18n resource with a central locale registry and direction metadata for future language additions.
- Frontend API, route, form, localization, accessibility and responsive behavior documentation.
- Source-controlled frontend authentication, overall architecture and database model diagrams.

### Changed

- Keep `npm run db:up` on its original MongoDB-only workflow while reserving the root `docker-compose.yml` for the complete same-origin stack.
- Document the development-tooling dependency advisories and enforce separate production-dependency and full-tree CI audit thresholds.
- Pin Node.js `24.23.0` across the root and both workspaces; enforce the engine range with `.npmrc` and align Node.js type definitions to the 24.x line.
- Add frontend workspace development, test and build commands.

### Documentation and maintenance

- Add the complete technical requirements baseline at revision 1.2 and reference it from the README and AI-assistance disclosure.
- Restore committed backend and frontend `.env.example` files required by the setup guide.
- Remove obsolete Arabic/RTL acceptance claims and stale phase-based developer-guide status text.
- Remove duplicate Postman collection backup resources; strengthen migration verification to compare request paths, methods, URLs, descriptions, headers, bodies, and scripts across YAML and JSON exports; keep only the canonical Native Git collection and JSON interchange export.
- Make the root package the single source of the application version.
