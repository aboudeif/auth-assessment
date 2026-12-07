# Engineering Standards

**Scope:** Authentication assessment — React, TypeScript, NestJS and MongoDB.
**Architecture:** Modular Monolith with pragmatic Clean Architecture.

## Priority levels

- **MUST:** Required for this assessment.
- **SHOULD:** Expected unless a documented trade-off justifies an exception.
- **OUT OF SCOPE:** Not required for this assessment and not to be added before the core requirements are complete.

## Code quality and maintainability

- Business logic must not contain unexplained magic numbers. Name values that represent policies or operational limits.
- Do not duplicate configuration values or create unnecessary constants and abstractions.
- Keep responsibilities separated by layer; domain and application code must not depend on framework or persistence implementations.
- Use strict TypeScript and runtime validation at system boundaries. Avoid unsafe type assertions and `any`.
- Keep modules cohesive and names semantic. Prefer the simplest design that satisfies a demonstrated requirement.
- Do not hardcode user-facing messages in components, services or use cases.

## Configuration and policies

- Environment-dependent URLs and secrets must not be hardcoded.
- Validate environment variables at startup and fail fast on invalid configuration.
- Each configurable policy must have a single source of truth.
- Keep password and identity policies centralized within each runtime; cross-runtime consistency is verified with shared fixtures rather than hidden duplicated rules.
- Keep complex regular expressions and meaningful operational limits in named policy/configuration definitions.

## Internationalization

- Externalize all user-facing translations.
- Use semantic, stable translation keys; do not derive keys from English display text.
- English is the only active locale for this assessment. Keep resources externalized and register locale metadata centrally so additional languages and their text direction can be added without locale-specific changes to feature components or services. Activating another registered locale later requires an explicit default-locale or user-selection policy.
- Do not assemble translated sentences from fragments when a complete semantic message is possible.

## API and error contracts

- Public API endpoints must be versioned (`/api/v1/...`).
- Backend errors must expose stable machine-readable error codes; localized messages belong in the presentation layer.
- Document request/response schemas, authentication, status codes and error responses with OpenAPI.
- Breaking API changes require a new version and documentation; preserve compatibility within an existing version.

## Versioning and dependencies

- Application releases follow Semantic Versioning.
- Keep release notes / `CHANGELOG.md` and Git release tags.
- Commit `package-lock.json`; use `npm ci` in CI.
- Review dependency advisories and breaking changes before updating. Do not apply blind major upgrades.

## Testing

- Unit tests cover domain policies and use cases, including negative paths.
- Integration tests cover persistence guarantees and database indexes.
- E2E tests cover the HTTP contract, authentication, authorization, cookies, session invalidation and security controls.
- Postman collections cover public endpoints with positive/negative scenarios and response assertions. Never export real credentials or secrets.
- Test outcomes must be reported truthfully; planned tests are not evidence of passing tests.

## Documentation

- Backend docs cover setup, environment, architecture, modules, use cases, repositories, authentication, security, errors, logging, tests and build.
- Frontend docs cover architecture, folder structure, routes, public component contracts, hooks, services, state, forms, i18n, configuration, styling and tests.
- Record material architecture/security decisions as concise ADRs.
- Keep security and privacy documentation aligned with implemented controls; distinguish technical controls from legal conclusions.

## Definition of Done

- [ ] Requirements and acceptance criteria are met.
- [ ] No unexplained magic numbers, duplicated configuration or hardcoded user-facing messages.
- [ ] Layer boundaries and dependency direction are respected.
- [ ] Types and runtime validation are correct.
- [ ] Security controls and their tests are reviewed.
- [ ] Errors use stable codes and do not leak internals.
- [ ] Positive, negative, race-condition and authorization paths are tested where relevant.
- [ ] Lint, formatting, typecheck, tests and build pass.
- [ ] Documentation, changelog and AI usage notes reflect the actual implementation.
- [ ] No real secrets or local environment files are committed.
