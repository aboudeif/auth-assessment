# Architecture

The application is a **Modular Monolith** using **Pragmatic Clean Architecture**. The browser reaches the versioned API through a same-origin `/api/v1` path. In local development Vite proxies `/api` to the NestJS API; the full-stack Docker runtime uses Nginx for the same purpose and keeps the API and authenticated MongoDB on the private Compose network.

## Overall architecture

Source diagram: `docs/diagrams/overall-architecture.mmd`.

```mermaid
flowchart LR
  Browser[React SPA] -->|same-origin /api/v1| Nginx[Nginx entry point]
  Nginx -->|static assets| Browser
  Nginx -->|/api proxy| API[NestJS API]
  API --> Presentation[Presentation]
  Presentation --> Application[Application use cases and ports]
  Application --> Domain[Domain policies and entities]
  Infrastructure[Infrastructure adapters] -. implements .-> Application
  Infrastructure --> Mongo[(MongoDB)]
```

## Backend modules

```text
backend/src/
├── shared/errors/           # stable error codes + coded-error base
├── config/                  # typed config + startup validation
├── common/                  # exception mapping, request origin, logging and validation
└── modules/
    ├── users/domain/        # user entity, repository contract and credential policy
    ├── users/infrastructure/# Mongoose schema, mapper and repository
    ├── auth/
    │   ├── domain/          # session entity, repository contract and timeout policy
    │   ├── application/     # use cases, session issuer and ports
    │   ├── infrastructure/ # Mongoose repo, Argon2id, token generator and clock
    │   └── presentation/    # versioned controller, DTOs, cookie service and guard
    └── health/              # database readiness endpoint
```

Dependencies point inward. Domain and Application do not import NestJS, Express, Mongoose or other infrastructure-specific packages. Mongoose documents are mapped inside Infrastructure and do not escape it.

## Frontend modules

```text
frontend/src/
├── app/                    # application shell, providers, routes and route utilities
├── features/authentication/# auth API, query model, forms, schemas and pages
└── shared/                 # HTTP client, config, reusable controls, i18n and styles
```

The frontend developer guide is `frontend/README.md`.

## Authentication and session flow

Source diagram: `docs/diagrams/authentication-session-flow.mmd`.

- Sign-up and sign-in set the session cookie and return the safe `{ user }` representation.
- After either mutation the frontend calls `/auth/me` and waits for server verification before opening the protected route.
- The current-user query is the only source of authenticated user state.
- Sign-out calls the backend first; after the `204` response the frontend clears the current-user query and navigates to sign-in.

## Database model and indexes

Source diagram: `docs/diagrams/database-model.mmd`.

- `users.email`: unique ascending index.
- `sessions.tokenHash`: unique ascending index.
- `sessions.expiresAt`: TTL index (`expireAfterSeconds: 0`) for cleanup only.
- `sessions.userId`: no index until a real user-based session query requires one.

Session authorization checks both idle and absolute expiration in application logic; MongoDB TTL deletion is not the authorization decision.

## API v1

| Method | Path                   | Auth                                                       |
| ------ | ---------------------- | ---------------------------------------------------------- |
| POST   | `/api/v1/auth/signup`  | Public; creates account and session                        |
| POST   | `/api/v1/auth/signin`  | Public; creates session                                    |
| POST   | `/api/v1/auth/signout` | Cookie optional; idempotent revocation and cookie clearing |
| GET    | `/api/v1/auth/me`      | Valid session cookie required                              |
| GET    | `/api/v1/health`       | Public readiness check                                     |

All API errors use stable `code` values. The frontend translates those codes and does not display or branch on the backend English `message` field.
