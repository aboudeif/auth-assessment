# Authentication Assessment — Complete Technical Requirements

**Document type:** Technical requirements baseline  
**Status:** Target specification for implementation and verification  
**Document revision:** 1.2  
**Scope:** React, TypeScript, NestJS, MongoDB, session-based authentication  
**Architecture:** Modular Monolith + Pragmatic Clean Architecture

> This document defines what the application must implement and how completion is verified. It is not a progress report. A requirement is not complete merely because code exists; it must pass its stated acceptance checks.

### Revision history

- **1.2:** Refines localization scope. The frontend MUST be localization-ready and support adding future locale resources without translation-specific changes to feature components, but only English is required for the current assessment. Arabic and other additional languages, a language switcher, and full RTL verification are optional enhancements, not acceptance requirements.
- **1.1:** Clarifies the Postman v12 workflow. Postman Native Git Collection Format v3 YAML is the canonical Git-managed source for Local Mode; Collection Format v2.1 JSON and Environment JSON are generated interchange/assessment exports. Adds Postman CLI execution to local verification and CI, and requires parity between the canonical resources and generated exports.

## 1. Requirement language and scope

The terms **MUST**, **SHOULD**, and **MAY** are normative:

- **MUST:** Required for technical completion.
- **SHOULD:** Expected unless a documented engineering reason justifies an exception.
- **MAY:** Optional enhancement; not a blocker for the assessment.

This specification combines the original assessment, the project's engineering standards and additions, and the decisions recorded during implementation. Where a project decision is more specific than the original brief, the project decision is the implementation target.

### 1.1 Product scope

The application MUST allow a user to:

1. Create an account using an email address, name, and password.
2. Sign in using email and password.
3. Restore an existing authenticated session when reopening or refreshing the application.
4. Access a protected application page that displays the required welcome message.
5. Sign out and revoke the current server-side session.
6. Optionally request a persistent session using **Remember me** during sign-in.

### 1.2 Explicit non-goals

The following are outside the current assessment scope unless separately approved:

- Multi-factor authentication.
- Password reset or email verification workflows.
- Social login, OAuth, and identity federation.
- Roles, permissions, administration, and multi-tenant access control.
- Redis or distributed session storage for a single API instance.
- Microservices or event-driven infrastructure.
- Storybook or a standalone design-system product.
- Search-engine optimization for the authenticated application.

These exclusions MUST NOT be treated as missing core functionality.

### 1.3 Separate delivery/submission checklist

This document intentionally focuses on implementation and technical verification. Recruiter handoff, creating the public GitHub repository, sharing the repository URL, and completing the AI-assistance disclosure file (`AI.md`) remain mandatory assessment/submission tasks, but they belong in a separate delivery checklist rather than the product's technical requirements baseline. This document does not claim formal legal or regulatory compliance.

## 2. Required technology stack

| Area                                    | Required choice                                                                                                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend framework                      | React + TypeScript                                                                                                                                                  |
| Frontend build tool                     | Vite                                                                                                                                                                |
| Frontend routing                        | React Router                                                                                                                                                        |
| Forms                                   | React Hook Form                                                                                                                                                     |
| Frontend validation                     | Zod                                                                                                                                                                 |
| Server state                            | TanStack Query                                                                                                                                                      |
| Localization                            | react-i18next                                                                                                                                                       |
| Styling                                 | Tailwind CSS, using logical properties/utilities to avoid hard-coded left/right layout assumptions and keep future locale-direction support straightforward         |
| Frontend tests                          | Vitest + React Testing Library                                                                                                                                      |
| Backend framework                       | NestJS + TypeScript                                                                                                                                                 |
| HTTP platform                           | NestJS Express adapter                                                                                                                                              |
| Backend validation                      | class-validator / ValidationPipe for DTO shape; domain policies for business rules                                                                                  |
| Database                                | MongoDB through Mongoose                                                                                                                                            |
| Password hashing                        | Argon2id                                                                                                                                                            |
| Backend configuration                   | @nestjs/config / typed configuration with Joi startup validation                                                                                                    |
| Backend tests                           | Jest; Supertest for HTTP E2E; mongodb-memory-server for isolated MongoDB tests                                                                                      |
| API documentation                       | @nestjs/swagger and OpenAPI                                                                                                                                         |
| API client testing                      | Postman v12 Native Git (Collection Format v3 YAML) + Postman CLI; Postman Collection v2.1 JSON and Environment JSON exports for interchange and assessment delivery |
| Local runtime                           | Docker Compose                                                                                                                                                      |
| Reverse proxy / same-origin entry point | Nginx                                                                                                                                                               |
| CI                                      | GitHub Actions                                                                                                                                                      |

Dependency upgrades MUST be reviewed for compatibility and security impact. The project MUST NOT perform blind major upgrades merely to silence an audit report.

## 3. Architecture and code organization

### 3.1 Architectural style

The application MUST remain a **Modular Monolith** using **Pragmatic Clean Architecture**. It MUST NOT introduce extra layers, abstractions, or interfaces without a concrete use case.

Backend dependencies MUST point inward:

```text
Presentation  ->  Application  ->  Domain
Infrastructure ----------------> Application/Domain contracts
```

The Domain and Application layers MUST NOT import NestJS, Express, Mongoose, or other infrastructure-specific packages.

### 3.2 Backend layers

The authentication module MUST preserve the following responsibilities:

```text
backend/src/modules/auth/
├── domain/
│   ├── entities and policies
│   ├── repository contracts
│   └── domain errors
├── application/
│   ├── use-cases
│   └── ports
├── infrastructure/
│   ├── Mongoose schemas and repositories
│   ├── Argon2id password hasher
│   ├── session token generator
│   └── system clock
└── presentation/
    ├── versioned controllers
    ├── DTOs
    ├── session guard and cookie service
    └── HTTP response mapping
```

The Users module MUST own user persistence and credential policies. Common concerns such as configuration, errors, logging, validation, and request-origin checks MUST remain outside individual use cases.

### 3.3 Ports and use cases

Only meaningful boundaries SHOULD be represented by ports. The agreed ports are:

- `UserRepository`
- `SessionRepository`
- `PasswordHasher`
- `SessionTokenGenerator`
- `Clock`

The core use cases MUST cover:

- Sign up.
- Sign in.
- Sign out.
- Authenticate/validate a session for protected requests.
- Retrieve the current authenticated user.

NestJS dependency wiring MUST be isolated in module/provider configuration. Mongoose documents MUST NOT leak outside the Infrastructure layer; repositories MUST map persisted records into application/domain objects.

### 3.4 Frontend organization

The frontend MUST use a feature-oriented structure. A suitable baseline is:

```text
frontend/src/
├── app/
│   ├── router/
│   ├── providers/
│   └── config/
├── features/
│   └── auth/
│       ├── components/
│       ├── hooks/
│       ├── pages/
│       ├── schemas/
│       └── services/
└── shared/
    ├── components/
    ├── hooks/
    ├── i18n/
    ├── services/
    └── styles/
```

This is a responsibility guide, not a requirement to create an empty folder for every category. Components, hooks, and services MUST have clear ownership and single responsibilities.

## 4. Functional requirements

### 4.1 Sign-up

The sign-up page and API MUST accept:

| Field    | Rules                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------ |
| Email    | Valid email format; trim whitespace; normalize to lowercase; maximum 254 characters              |
| Name     | Trim whitespace; minimum 3 and maximum 100 characters                                            |
| Password | Minimum 8 and maximum 128 characters; at least one letter, one number, and one special character |

The password character checks MUST support Unicode letters and decimal digits. A special character is a character that is neither a letter, digit, nor whitespace.

The backend MUST enforce the rules independently of the frontend. Frontend validation is for user experience and MUST NOT be the security boundary.

Successful sign-up MUST create the user, issue a new session, set the session cookie, and return the safe user representation.

An email already in use MUST return HTTP `409` with code `EMAIL_ALREADY_EXISTS`.

### 4.2 Sign-in

The sign-in page and API MUST accept:

- Email.
- Password.
- Optional boolean `rememberMe`; omitted means `false`.

Successful sign-in MUST issue a fresh opaque session token, persist only its verifier/hash, set the cookie, and return the safe user representation.

An unknown email and an incorrect password MUST produce the same public status and error code (`401 INVALID_CREDENTIALS`). The backend MUST perform a dummy Argon2id verification for an unknown email to reduce account-enumeration timing differences.

### 4.3 Current user and protected route

`GET /api/v1/auth/me` MUST require a valid session cookie and return the authenticated user's safe representation.

The protected frontend route MUST:

- Restore authentication by querying `/auth/me` on application load/refresh.
- Show a loading state while the session is being resolved.
- Render the protected page only after successful authentication.
- Redirect unauthenticated users to sign-in.
- Avoid storing or trusting a client-side boolean as proof of authentication.

The application page MUST display the exact required English message through the translation key `application.welcome`, with the English resource containing `Welcome to the application.`

### 4.4 Sign-out

`POST /api/v1/auth/signout` MUST revoke the current server-side session when a valid session is supplied and clear the session cookie.

Sign-out MUST be idempotent: a missing, invalid, or already-revoked session MUST not prevent cookie clearing or cause an internal error. The endpoint MUST return HTTP `204`.

After sign-out, reuse of the former cookie MUST NOT authenticate the user.

## 5. API contract

### 5.1 Versioning and endpoints

All public API endpoints MUST use URI versioning under `/api/v1`.

| Method | Endpoint               | Authentication                                  | Success                               |
| ------ | ---------------------- | ----------------------------------------------- | ------------------------------------- |
| `POST` | `/api/v1/auth/signup`  | No existing session required                    | `201 Created`                         |
| `POST` | `/api/v1/auth/signin`  | No existing session required                    | `200 OK`                              |
| `POST` | `/api/v1/auth/signout` | Cookie may be absent; request origin is checked | `204 No Content`                      |
| `GET`  | `/api/v1/auth/me`      | Valid session cookie required                   | `200 OK`                              |
| `GET`  | `/api/v1/health`       | Public                                          | `200 OK` or `503 Service Unavailable` |

The API MUST preserve backward compatibility within a version. A breaking public contract change MUST be introduced under a new API version and documented. Internal classes and services MUST NOT receive artificial versions.

### 5.2 Success response

Sign-up, sign-in, and current-user responses MUST expose only:

```json
{
  "user": {
    "id": "string",
    "email": "string",
    "name": "string",
    "createdAt": "ISO-8601 date-time"
  }
}
```

The response MUST NOT contain a password, password hash, raw session token, session token hash, MongoDB document, or internal persistence metadata.

### 5.3 Error response

All API errors MUST use one stable contract:

```json
{
  "statusCode": 400,
  "code": "VALIDATION_FAILED",
  "message": "The request is invalid.",
  "details": {
    "password": ["PASSWORD_MISSING_NUMBER"]
  }
}
```

`details` is optional. Stable `code` values are the client contract. The frontend MUST translate by code and MUST NOT branch on the English `message` text. The backend fallback message MUST be centralized rather than duplicated through controllers or use cases.

The current public error-code set MUST include:

- `VALIDATION_FAILED`
- `EMAIL_ALREADY_EXISTS`
- `INVALID_CREDENTIALS`
- `UNAUTHENTICATED`
- `FORBIDDEN_ORIGIN`
- `RATE_LIMITED`
- `NOT_FOUND`
- `PAYLOAD_TOO_LARGE`
- `BAD_REQUEST`
- `INTERNAL_ERROR`

Validation detail codes MUST be stable and field-specific, for example `PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG`, `PASSWORD_MISSING_LETTER`, `PASSWORD_MISSING_NUMBER`, `PASSWORD_MISSING_SPECIAL`, `NAME_TOO_SHORT`, `NAME_TOO_LONG`, and `EMAIL_INVALID`.

Unexpected errors MUST return a generic `500 INTERNAL_ERROR`; stack traces, database errors, and internal messages MUST NOT be returned to clients.

## 6. Authentication and session security

### 6.1 Session token generation and storage

- Session tokens MUST be generated using a cryptographically secure random generator.
- The raw token MUST contain 32 random bytes before encoding.
- The token MUST be sent only through the session cookie.
- MongoDB MUST store only a SHA-256 hash of the token, never the raw token.
- The hash MUST be unique in the sessions collection.
- A new session identifier MUST be issued after successful authentication; session identifiers MUST NOT be accepted from untrusted client input.
- Logout MUST delete/revoke the matching server-side session.

### 6.2 Session lifetime policy

All lifetime values MUST come from validated configuration and be converted into one internal time unit at the configuration boundary.

| Session type | Idle timeout | Absolute timeout |
| ------------ | -----------: | ---------------: |
| Normal       |   30 minutes |          8 hours |
| Remember me  |       7 days |          30 days |

Rules:

1. The effective expiry is the earlier of `lastActivityAt + idleTTL` and `absoluteExpiresAt`.
2. Activity may slide idle expiry, but MUST never extend the absolute expiry.
3. The session authentication use case/guard MUST enforce both expirations on every protected request.
4. MongoDB TTL deletion is cleanup only; it MUST NOT be relied on as the authorization decision.
5. The activity timestamp and expiry SHOULD be persisted no more than once per configured touch interval (currently 60 seconds) to avoid a database write on every request.
6. Expired, deleted, malformed, or otherwise invalid sessions MUST be unauthenticated even if an expired MongoDB document has not yet been removed by TTL cleanup.

### 6.3 Session cookie

The session cookie MUST use:

- `HttpOnly: true`
- `SameSite: Strict`
- `Path: /`
- No `Domain` attribute
- `Secure: true` in production

Cookie name:

- Development over local HTTP: `sid`.
- Production over HTTPS: `__Host-sid`.

The `__Host-` prefix MUST only be used with Secure, Path `/`, and no Domain. Cookie name and Secure behavior MUST be configuration-driven and validated at startup.

Normal sessions MUST use a browser-session cookie (no persistent Expires/Max-Age). Remember-me sessions MUST persist until their configured absolute expiration. Cookie clearing MUST use the same name, path, and security attributes used when setting it.

### 6.4 Password hashing

Passwords MUST be hashed using Argon2id, not encrypted or stored in plaintext.

The committed baseline parameters are:

- Memory: at least `19,456 KiB`.
- Time cost: at least `2`.
- Parallelism: `1` by default.

The values MUST be configuration-driven and validated against the algorithm/library constraints during startup. A configuration accepted by validation MUST be usable by the installed Argon2 library.

Password hashes MUST never appear in API responses or logs. Passwords MUST never be logged.

### 6.5 Sign-in enumeration resistance

For an unknown email, the backend MUST execute a dummy password verification using a dummy hash generated at startup with the same Argon2 parameters. The public response for an unknown user and wrong password MUST remain the same.

A signup duplicate-email response (`409 EMAIL_ALREADY_EXISTS`) is an accepted UX trade-off for this assessment and MUST be mitigated with rate limiting; it is not the same contract as sign-in failure.

### 6.6 CSRF and same-origin assumptions

The accepted deployment model is same-origin: the browser calls relative `/api/v1/...` paths; Vite proxies API requests in development and Nginx routes them in the full-stack runtime.

Within this topology:

- `SameSite=Strict` MUST be enabled.
- Every state-changing HTTP method MUST carry an exact allowlisted `Origin`; a missing or untrusted Origin MUST be rejected with `403 FORBIDDEN_ORIGIN`.
- Safe methods are `GET`, `HEAD`, and `OPTIONS`; they MUST NOT mutate application state.
- Requests with a body MUST use JSON; unsupported content types MUST be rejected.
- CORS MUST use an explicit origin allowlist and credentials support; wildcard origins MUST NOT be accepted.

A separate CSRF token is not required under the currently accepted same-origin design. If the frontend/API are moved to different sites, cookie policy changes, or cross-site use is introduced, this decision MUST be revisited and documented before deployment.

### 6.7 Rate limiting

Sign-up and sign-in MUST be rate-limited. The current baseline is **5 requests per 60 seconds**, configurable through environment settings. Rate limiting SHOULD be applied to these sensitive endpoints rather than globally throttling routine `/auth/me` session restoration.

The correct client IP MUST be derived when behind a reverse proxy. Proxy trust depth MUST be explicit and configurable (`TRUST_PROXY_HOPS`); it MUST NOT blindly trust arbitrary forwarded headers.

In-memory throttling is acceptable for the current single-instance assessment. If multiple API replicas are introduced, a shared rate-limit store becomes necessary and the decision MUST be revisited. Redis is not required for the current scope.

### 6.8 HTTP and browser security

- Helmet MUST be configured for the backend.
- The frontend MUST prevent unsafe HTML injection and use safe rendering by default.
- `HttpOnly` MUST NOT be described as complete XSS protection: it prevents script access to the cookie value, not authenticated requests issued by an injected script.
- The frontend deployment MUST apply an appropriate Content Security Policy and other security headers. Swagger UI may require a separately scoped development-only policy.
- Swagger UI MUST be disabled in production, regardless of an environment flag.
- Request bodies MUST be size-limited (current baseline: 10 KiB).
- Malformed JSON and oversized bodies MUST produce the stable JSON error contract, not an HTML stack trace.
- Request-receive timeout MUST be configurable (current baseline: 10 seconds). This Node server setting MUST NOT be mistaken for a database query or complete handler execution deadline; those require separate controls if needed.

## 7. Data model and persistence requirements

### 7.1 User record

The user record MUST contain only required account data:

- `email` (normalized lowercase, unique)
- `name` (trimmed)
- `passwordHash`
- `createdAt`

The unique email index MUST be enforced by MongoDB. The application MUST NOT rely on a check-then-insert sequence for uniqueness. Duplicate-key error `E11000` MUST be mapped to `EMAIL_ALREADY_EXISTS`.

### 7.2 Session record

The session record MUST contain:

- `userId`
- `tokenHash`
- `createdAt`
- `lastActivityAt`
- `expiresAt` (effective idle/absolute expiry used for TTL cleanup)
- `absoluteExpiresAt`
- `rememberMe`

Required indexes:

- Unique `users.email`.
- Unique `sessions.tokenHash`.
- TTL index on `sessions.expiresAt` with `expireAfterSeconds: 0`.

A `sessions.userId` index MUST NOT be added without a query/use case that needs it. Indexes MUST be justified by actual query patterns.

### 7.3 Database behavior

- Mongoose schemas and documents MUST remain inside Infrastructure.
- Repository methods MUST return mapped application/domain records.
- MongoDB must be unavailable to public network interfaces in local development and production.
- Production database access MUST use authentication and least-privilege credentials.
- Data volumes MUST persist across container restarts.
- Test suites MUST use isolated databases and MUST NOT touch developer data.

## 8. Configuration and environment requirements

### 8.1 Single source of truth

Configurable values MUST be defined once in the backend configuration layer and exposed as a typed immutable configuration object. `.env.example` documents the required values but MUST NOT become a second competing implementation of defaults.

Configuration values include at minimum:

- `NODE_ENV`, `PORT`, `LOG_LEVEL`, `SWAGGER_ENABLED`
- `MONGODB_URI`, `CORS_ORIGINS`
- `COOKIE_NAME`, `COOKIE_SECURE`
- Normal and remembered idle/absolute session TTLs
- Session activity touch interval
- Argon2 memory, time cost, and parallelism
- Throttle limit and window
- Body size limit and request receive timeout
- `TRUST_PROXY_HOPS`
- Frontend API path/base configuration (`VITE_API_BASE_URL`)

### 8.2 Validation behavior

- Environment variables MUST be validated at application startup.
- Invalid/missing required settings MUST cause fail-fast startup with actionable developer-facing errors.
- Production MUST reject insecure cookie settings, a cookie name without the `__Host-` prefix, or non-HTTPS CORS origins.
- Production MUST reject Swagger being enabled.
- CORS origins MUST be exact origins: no wildcard, path, or trailing slash.
- Secrets and real connection strings MUST NOT be committed.
- Environment-dependent URLs MUST NOT be hardcoded in application source.

### 8.3 Units and defaults

Time, size, and other units MUST be explicit in variable names. Conversion to the internal unit MUST happen at the configuration boundary, not repeatedly throughout business logic.

Defaults MUST be centralized. No unexplained magic values or duplicated configuration values are allowed in business logic.

## 9. Frontend technical requirements

### 9.1 HTTP client and authentication state

- A single shared HTTP client MUST own the API base path, credentials behavior, timeout policy, and API error normalization.
- The browser MUST send session cookies using `credentials: 'include'` (or the equivalent supported client setting).
- The frontend MUST NOT store session tokens or authentication secrets in `localStorage`, `sessionStorage`, or JavaScript-readable cookies.
- API calls MUST use the same-origin `/api/v1` path in the accepted topology.
- TanStack Query MUST own server state. The authenticated user state MUST be derived from the `/auth/me` query; Redux or a duplicate auth context is not required.
- Sign-in and sign-up MUST refresh/update the current-user query after success.
- Sign-out MUST call the server first, then clear/invalidate relevant query state and navigate to sign-in.

### 9.2 Forms and validation

- React Hook Form MUST manage form submission and field state.
- Zod MUST validate frontend input.
- Frontend and backend MUST each enforce the same business rules in their own runtime; a shared cross-runtime code package is not required.
- `test-fixtures/password-policy-cases.json` MUST be consumed by backend and frontend tests to prove parity for agreed password/name/email examples.
- Validation schemas MUST return semantic codes or keys, not hardcoded user-facing messages.
- Submit actions MUST be disabled while a request is pending and must prevent duplicate submissions.
- Async requests SHOULD use cancellation where appropriate and MUST avoid state updates after a component has unmounted.
- Server errors MUST be mapped by stable API error code and translated for display.

### 9.3 Routes and pages

The frontend MUST provide:

- Sign-up page.
- Sign-in page, including Remember me.
- Protected application/welcome page.
- Sign-out action.
- Not-found handling or a safe fallback route.

The protected route MUST use server-verified session state, not only in-memory client state.

### 9.4 Localization readiness

- English (`en`) MUST be available as the current and default UI locale.
- Translation resources MUST be externalized, for example under `locales/en`, and MUST NOT be embedded as hardcoded user-facing strings in UI components, hooks, schemas, or services.
- Translation keys MUST be semantic and consistent (e.g. `auth.signup.title`, `errors.EMAIL_ALREADY_EXISTS`, `application.welcome`).
- The i18n setup MUST allow an additional locale to be added by providing its translation resource and locale metadata/configuration; existing feature components and services MUST NOT require translation-specific code changes.
- Missing translations MUST fall back safely to English.
- Locale metadata/configuration SHOULD be the single place that defines locale identifiers, display names, and text direction. Layout code SHOULD use logical spacing/alignment properties rather than hard-coded left/right assumptions.
- Date, time, and number formatting SHOULD use localization-aware utilities.
- A language switcher, Arabic translations, other additional language packs, and end-to-end RTL verification are NOT required for the current assessment. They MAY be added later as separate enhancements and MUST NOT block technical completion.
- The current application does not need to expose a language-selection control while English is the only required active locale.

### 9.5 Accessibility and responsive behavior

The frontend MUST provide:

- Correct labels and input types/autocomplete attributes.
- Keyboard-operable controls and visible focus states.
- Field errors associated with inputs (for example, `aria-describedby`).
- Accessible loading and submission feedback.
- Sufficient contrast and semantic landmarks/headings.
- Responsive layouts tested at representative viewport widths: 320, 375, 768, 1024, and 1440 CSS pixels.

### 9.6 Components and performance

Reusable public components MUST have documented props, required/optional behavior, variants, states, and callbacks where applicable. Internal one-off components do not need disproportionate documentation.

The application SHOULD avoid unnecessary bundles and repeated requests. Lazy loading and caching SHOULD be introduced where they improve the actual application; they MUST NOT become speculative complexity for a small assessment.

## 10. Clean Code and engineering standards

The following rules apply across backend and frontend:

1. No unexplained magic numbers in business logic.
2. No duplicated configuration values.
3. No hardcoded user-facing messages in components, services, or use cases.
4. No hardcoded environment-dependent URLs or secrets.
5. All user-facing translations are externalized.
6. Translation keys are semantic and consistent.
7. Backend API errors use stable error codes.
8. Configurable policies have a single source of truth per runtime.
9. Environment variables are validated at startup.
10. No unnecessary constants, interfaces, factories, abstractions, or configuration layers.
11. Prefer explicit types; avoid `any` and unsafe type assertions. Any unavoidable assertion MUST have a clear justification.
12. Keep functions and classes focused; follow Single Responsibility and Dependency Inversion where they create real boundaries.
13. Business rules belong in domain/application logic, not controllers, DTO decorators, UI components, or persistence adapters.
14. Controllers handle HTTP concerns; use cases orchestrate application behavior; repositories handle persistence.
15. Mongoose models/documents MUST NOT escape Infrastructure.
16. No `console` logging in application code; use the structured logger.
17. Imports MUST follow the configured ordering rules.
18. ESLint and Prettier MUST be enforced. The `no-magic-numbers` rule MAY exempt semantically obvious values such as `0`, `1`, and `-1`, as configured by the project.
19. TypeScript MUST use strict mode and `noUncheckedIndexedAccess`.
20. Tests MUST assert behavior and contracts, not mirror implementation details without a reason.

## 11. Logging, monitoring, and health

- Backend logging MUST be structured (Pino/NestJS integration).
- Each request MUST have a request ID; a valid incoming request ID may be preserved, otherwise one is generated.
- Logs MUST redact cookies and authorization headers.
- Passwords, raw session tokens, token hashes, request bodies containing credentials, and database secrets MUST NOT be logged.
- Authentication logs SHOULD record safe events such as signup/signin success, signout, and security failures without exposing credentials.
- Health MUST check the API's MongoDB connection and return `200` when healthy and `503` when the dependency is unavailable.
- Health responses MUST NOT leak credentials, connection strings, or internal stack traces.

## 12. Testing and verification requirements

A feature is complete only when its relevant test layer passes.

### 12.1 Backend unit tests — Jest

MUST cover:

- Email/name/password policies and normalization.
- Session lifetime selection and expiry calculations.
- Idle and absolute expiry evaluation.
- Session expiry sliding and absolute cap.
- Activity touch interval behavior.
- Use-case behavior with in-memory fakes.
- Generic sign-in failure behavior and dummy verification invocation.
- Error-code mapping and safe error bodies.

### 12.2 Backend integration tests — Jest + mongodb-memory-server

MUST cover:

- User and session repository behavior against MongoDB.
- Unique user email index.
- Unique session token-hash index.
- TTL index definition.
- Concurrent signup using the same normalized email: exactly one creation succeeds and duplicates map to the stable conflict error.
- Session lookup, touch, and revocation persistence.
- Mapper behavior and repository error translation.

### 12.3 Backend HTTP E2E — Supertest

E2E MUST boot the actual NestJS/Express application with isolated MongoDB and exercise real HTTP requests. A FakeClock MUST be injectable for time-dependent tests; tests MUST NOT rely on `sleep` to simulate expiry.

Minimum scenarios:

- Successful signup and automatic sign-in.
- Invalid email, name, and password cases.
- Duplicate email and concurrent signup.
- Successful sign-in and generic wrong-password/unknown-email failure.
- Correct cookie flags and cookie name in development/production configuration tests.
- Normal browser-session cookie vs persistent Remember-me cookie.
- Authenticated `/me`, unauthenticated `/me`, malformed/invalid cookie.
- Idle expiry, absolute expiry, and expired-but-not-yet-TTL-deleted session.
- Sliding idle expiry never exceeds absolute expiry.
- Activity touch interval avoids writes on every request.
- Logout revocation and reuse of the former cookie.
- Idempotent logout.
- Missing and untrusted Origin on state-changing requests.
- Safe methods do not mutate state.
- Unsupported content type, invalid payload shape, unexpected properties, and NoSQL-injection-shaped inputs.
- Rate limiting on sign-up/sign-in.
- Oversized body and malformed JSON use the stable API error contract.
- API responses and logs do not leak password hashes, raw session tokens, or internal errors.
- Health behavior when MongoDB is connected and unavailable.

### 12.4 Frontend tests — Vitest + React Testing Library

MUST cover:

- Sign-up and sign-in form validation.
- Shared fixture parity with backend policies.
- Pending submission state and duplicate-submit prevention.
- Mapping of API error codes to localized messages.
- `/auth/me` loading, success, and unauthenticated behavior.
- Protected route behavior.
- Sign-in/sign-up session refresh behavior.
- Sign-out and query-state cleanup.
- Remember-me input behavior.
- English resource completeness and i18n fallback behavior.
- Ability to register an additional locale resource without changing feature components or services.
- Arabic translation parity, language switching, and RTL behavior are optional and are not required test gates for this assessment.
- Accessible labels and field-error associations.

### 12.5 Postman API testing

Postman MUST be used as the independent external-client API verification layer. The project MUST support the current Postman v12 Local Mode workflow and preserve an interoperable assessment/export format.

The canonical, Git-managed Postman resources MUST use **Postman Collection Format v3 YAML** through Postman Native Git. This is the editable source of truth for collections and environments in the repository. The repository MUST include the Native Git workspace manifest and the Postman collection/environment resources required to reopen the project in Local Mode.
Postman v12 Local Mode MUST use its Native Git v3 YAML resources; legacy JSON collection and environment files MUST NOT be used as the Local Mode working files. JSON remains a supported export/interchange format for sharing, assessment delivery, and compatible tooling, but it is not the Local Mode source format.

The project MUST also provide the following generated interchange/assessment exports:

- A Postman Collection Format v2.1 JSON export.
- A safe local Environment JSON example containing placeholders and non-secret local defaults only.

The JSON exports are derived artifacts. They MUST be regenerated from the approved Native Git/Cloud resources when those resources change; they MUST NOT be maintained as an independently edited second source of truth. A change to requests, scripts, assertions, variables, or folders MUST be reflected in both formats before delivery. The two representations MUST be checked for behavioral parity, including request definitions and post-response assertions.

The Postman Collection MUST independently cover all public endpoints and meaningful positive/negative scenarios, including:

- Sign-up success, invalid email, weak password, and duplicate email.
- Sign-in success and invalid credentials.
- Sign-out.
- Current user while authenticated, unauthenticated, and using an invalid/revoked session.
- Rate limit behavior.
- Invalid payload and unexpected properties.

Each request MUST assert relevant status codes, response structure, required/forbidden fields, authentication behavior, and cookie behavior where applicable. Cookie flags MUST be inspected through response headers. Collections and environments MUST NOT contain real credentials, secrets, or production connection strings.

The **Postman CLI** MUST be used to run the Git-managed Collection Format v3 YAML resources locally and in CI. The CLI run MUST use the repository's local/CI environment configuration and MUST NOT require uploading run results to Postman Cloud. Newman is not the required runner for Local Mode v3 resources; it MAY be used only for the exported v2.1 JSON compatibility artifact when needed.

Postman is an additional external-client verification layer; it does not replace Jest, integration tests, or Supertest E2E.

## 13. API and developer documentation requirements

### 13.1 OpenAPI / Swagger

- OpenAPI MUST be generated from NestJS controllers, DTOs, and decorators.
- Swagger UI MUST be available in development only.
- An exported specification MUST be maintained at `docs/api/openapi.json`.
- Request and response schemas, status codes, stable error codes, validation details, required headers, and cookie-auth requirements MUST be documented.
- The exported specification MUST be regenerated and checked when public API contracts change.

### 13.2 Postman artifacts

The repository MUST include the following two representations:

**Canonical Postman Native Git resources (Postman v12 Local Mode):**

```text
.postman/
└── resources.yaml

postman/
├── collections/
│   └── <auth-collection>/
│       └── ... Collection Format v3 YAML resources ...
└── environments/
    └── ... Native Git environment resources ...
```

The exact resource filenames and nested layout MUST follow the Postman Native Git schema generated/recognized by the supported Postman v12 client. The `.postman/resources.yaml` manifest MUST map local resources to their Postman workspace elements. The canonical collection and environment resources MUST be editable in Local View and reviewable/versionable through Git.

**Generated interchange and assessment exports:**

```text
docs/postman/
├── auth-api.collection.json          # Postman Collection Format v2.1
└── local.environment.example.json    # Safe, shareable example values only
```

The v2.1 Collection JSON and Environment JSON files MUST be generated/exported from the approved Native Git/Cloud resources. They MUST NOT become a separately maintained source of truth. The export process MUST preserve the requests, folders, variables, scripts, and assertions needed for equivalent API test behavior. Any format-conversion limitation MUST be documented and MUST NOT silently remove or weaken an assertion.

Environment examples MUST use placeholders and safe local values only. Secret values, personal tokens, production connection strings, and machine-specific local values MUST NOT be committed. Postman local-only values or a secrets manager/Vault MUST be used for sensitive values.

### 13.3 Architecture and diagrams

The repository MUST document the architecture and include source-controlled diagrams for:

- Overall architecture.
- Authentication/session flow.
- Database model and indexes.

Mermaid `.mmd` files are acceptable and SHOULD be kept aligned with the implementation.

### 13.4 Backend and frontend developer guides

Backend documentation MUST cover installation, configuration, environment variables, database setup, module responsibilities, use cases, repository/port contracts, authentication flow, security decisions, error handling, logging, testing, build, and runtime/deployment.

Frontend documentation MUST cover architecture, folder structure, routes/protected routes, public component contracts, important hooks, services, state management, forms/validation, localization, configuration, styling/responsive behavior, and test commands.

Documentation MUST describe the current implementation truthfully. Planned or unverified features MUST NOT be described as completed.

## 14. Versioning and dependency management

- The application version MUST follow Semantic Versioning (`MAJOR.MINOR.PATCH`).
- The version MUST have one authoritative source; it MUST NOT be manually duplicated across multiple files.
- The API MUST use URI versioning (`/api/v1`).
- Breaking API changes MUST be documented and introduced under a new API version.
- Release tags and a changelog MUST be maintained for releases.
- `package-lock.json` MUST be committed.
- CI MUST use `npm ci`, not an unconstrained install.
- Node.js MUST be pinned to a supported LTS line through the repository's runtime declaration/version file, and local/CI/runtime versions MUST agree.
- Dependency updates MUST be deliberate; compatibility, lockfile changes, and security advisories MUST be reviewed.
- No security advisory may be silently ignored. Any accepted risk MUST identify the affected dependency, whether it is runtime or development-only, impact, mitigation, and a revisit condition.

## 15. Docker and runtime requirements

The complete local stack MUST be runnable through Docker Compose and preserve the same-origin browser/API model.

Logical components:

- Frontend static application.
- Nginx entry point serving the frontend and proxying `/api` to the backend.
- NestJS backend API.
- MongoDB with a persistent volume and health check.

Requirements:

- Browser requests MUST remain same-origin; no browser token storage or cross-origin auth workaround.
- Nginx MUST forward required headers and the configured proxy information correctly.
- `TRUST_PROXY_HOPS` MUST match the actual proxy topology.
- MongoDB MUST use authentication and least-privilege credentials in the production-like stack.
- MongoDB MUST NOT be exposed publicly; local development port binding, if enabled, MUST be loopback-only.
- Secrets MUST be injected through environment/secret mechanisms and MUST NOT be baked into images or committed.
- Services MUST have appropriate health checks and startup dependencies.
- Database data MUST persist across ordinary container restarts.
- Production configuration MUST use HTTPS and production cookie settings.

## 16. CI requirements

GitHub Actions MUST run the repository's verification pipeline on relevant pushes and pull requests.

Minimum pipeline:

1. Install with `npm ci` using the committed lockfile.
2. Check formatting.
3. Run ESLint.
4. Run TypeScript type checks.
5. Run backend unit tests.
6. Run backend integration tests.
7. Run backend HTTP E2E tests.
8. Run frontend tests.
9. Build backend and frontend.
10. Run the Postman Collection Format v3 resources with the Postman CLI against the local/CI integration stack, using non-production test data and environment values supplied by the CI environment.
11. Review dependency vulnerabilities and enforce the documented severity policy.

The Postman CLI version or installation source MUST be controlled and repeatable in CI. CI MUST NOT require a Postman Cloud API key merely to execute the local collection and tests; uploading run results to Postman Cloud MAY be enabled separately through a secret when explicitly desired.

The CI pipeline MUST fail when a required quality gate fails. Any skipped test suite or accepted security advisory MUST be explicit and documented; it MUST NOT be presented as a successful full verification.

## 17. Required environment/configuration baseline

The current backend configuration baseline includes:

| Variable                                  | Current baseline / rule                                     |
| ----------------------------------------- | ----------------------------------------------------------- |
| `NODE_ENV`                                | `development`, `test`, or `production`                      |
| `PORT`                                    | `3000` by default                                           |
| `LOG_LEVEL`                               | Configurable structured-log level                           |
| `SWAGGER_ENABLED`                         | Development only; production must reject enabling it        |
| `MONGODB_URI`                             | Required and validated                                      |
| `CORS_ORIGINS`                            | Required explicit comma-separated allowlist; no wildcard    |
| `COOKIE_NAME`                             | `sid` in development; `__Host-sid` in production            |
| `COOKIE_SECURE`                           | `false` locally over HTTP; `true` in production             |
| `SESSION_IDLE_TTL_MINUTES`                | `30`                                                        |
| `SESSION_ABSOLUTE_TTL_HOURS`              | `8`                                                         |
| `REMEMBER_IDLE_TTL_DAYS`                  | `7`                                                         |
| `REMEMBER_ABSOLUTE_TTL_DAYS`              | `30`                                                        |
| `SESSION_ACTIVITY_TOUCH_INTERVAL_SECONDS` | `60`                                                        |
| `ARGON2_MEMORY_KIB`                       | At least `19456`                                            |
| `ARGON2_TIME_COST`                        | At least `2`                                                |
| `ARGON2_PARALLELISM`                      | `1` baseline                                                |
| `THROTTLE_LIMIT`                          | `5`                                                         |
| `THROTTLE_TTL_SECONDS`                    | `60`                                                        |
| `BODY_LIMIT_KB`                           | `10`                                                        |
| `REQUEST_TIMEOUT_MS`                      | `10000` request-receive timeout baseline                    |
| `TRUST_PROXY_HOPS`                        | `0` locally; set to actual trusted proxy depth behind Nginx |
| `VITE_API_BASE_URL`                       | Same-origin API path, normally `/api/v1`                    |

The authoritative defaults MUST remain in the typed backend configuration implementation. This table and `.env.example` are documentation mirrors, not competing sources of runtime truth.

## 18. Definition of Done — technical completion checklist

The technical scope is complete only when all applicable items below are checked:

### Backend

- [ ] All public endpoints are implemented under `/api/v1`.
- [ ] Sign-up and sign-in enforce the documented policies.
- [ ] Passwords use the approved Argon2id configuration.
- [ ] Session tokens are random, opaque, and stored only as hashes.
- [ ] Idle and absolute expiration are enforced by the application.
- [ ] Logout revokes the server-side session.
- [ ] Cookie and same-origin/Origin protections match the ADR.
- [ ] Rate limiting, body limits, and configuration validation work.
- [ ] Stable error contract is returned for application and middleware errors.
- [ ] Structured logging redacts sensitive data.
- [ ] MongoDB indexes and health behavior are verified.

### Frontend

- [ ] Sign-up, sign-in, protected welcome, session restoration, and sign-out work.
- [ ] No session token is stored in browser-accessible storage.
- [ ] API errors are translated using stable error codes.
- [ ] English is the default active locale; user-facing strings are externalized under semantic translation keys.
- [ ] The i18n configuration supports adding a future locale resource with safe fallback to English, without translation-specific changes to feature components/services.
- [ ] Additional translations, a language switcher, and RTL verification are optional and are not acceptance blockers.
- [ ] Forms and routes are tested and accessible.
- [ ] Responsive behavior is verified at the required representative widths.

### Verification and runtime

- [ ] Backend unit tests pass.
- [ ] MongoDB integration tests pass.
- [ ] HTTP E2E security/authentication tests pass.
- [ ] Frontend component tests pass.
- [ ] Postman Collection assertions pass against a running API.
- [ ] OpenAPI export matches the implemented API.
- [ ] Full-stack Docker Compose starts and passes health checks.
- [ ] CI completes all required gates from a clean install.
- [ ] No unreviewed dependency vulnerabilities remain.

### Technical documentation

- [ ] Backend and frontend developer guides match the actual implementation.
- [ ] Architecture, authentication, and database diagrams match the actual implementation.
- [ ] Configuration and API contracts are documented.
- [ ] Known limitations and accepted risks are explicitly recorded.

A checkbox MUST remain unchecked when its implementation or verification has not actually happened.

## 19. Deferred decisions and revisit triggers

| Decision                                    | Current position                                 | Revisit when                                          |
| ------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------- |
| Redis/shared rate-limit store               | Not required                                     | More than one API replica is deployed                 |
| `sessions.userId` index                     | Not required                                     | A real query pattern needs user-based session lookup  |
| Dedicated CSRF token                        | Not required under current same-origin design    | Cross-site frontend/API or cookie topology changes    |
| MFA/password reset                          | Out of scope                                     | Product requirements explicitly add them              |
| Storybook                                   | Not required                                     | A reusable design system grows beyond this assessment |
| Separate application versions per workspace | Not required; one monorepo release is acceptable | Frontend and backend are independently released       |

Any change to an accepted architectural/security decision MUST be recorded in an ADR with context, alternatives, consequences, and verification impact.
