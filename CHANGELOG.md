# Changelog

All notable project changes are documented here. This project follows Semantic Versioning for releases.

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
