# Architecture

Modular monolith, four layers, dependencies point inward (see ADR-001).

```mermaid
flowchart LR
  FE[React SPA] -->|/api/v1 same origin| PRES
  subgraph API[NestJS]
    PRES[Presentation\ncontrollers, DTOs, guard, filter] --> APP[Application\nuse cases + ports]
    APP --> DOM[Domain\nentities, policies, errors]
    INFRA[Infrastructure\nMongoose, Argon2id, crypto, clock] -. implements ports .-> APP
  end
  INFRA --> DB[(MongoDB)]
```

## Backend modules (planned)

```text
backend/src/
├── config/                  # typed config + startup validation
├── common/                  # exception filter, request id, logging
└── modules/
    ├── users/
    └── auth/
        ├── domain/          # password/name policies, domain errors
        ├── application/     # sign-up, sign-in, sign-out, get-current-user + ports
        ├── infrastructure/  # repositories, hasher, token generator, clock
        └── presentation/    # controllers (v1), DTOs, session guard
```

## API (v1)

| Method | Path                 | Auth    |
| ------ | -------------------- | ------- |
| POST   | /api/v1/auth/signup  | public  |
| POST   | /api/v1/auth/signin  | public  |
| POST   | /api/v1/auth/signout | session |
| GET    | /api/v1/auth/me      | session |
| GET    | /api/v1/health       | public  |

## Error contract

```ts
type ApiError = {
  statusCode: number;
  code: string; // stable, e.g. EMAIL_ALREADY_EXISTS
  message: string; // English fallback; UI translates by code
  details?: Record<string, string[]>; // field -> codes
};
```

## Frontend

Feature-based: `app/` (providers, routes, config), `features/authentication/`, `shared/`.
Details in `frontend/README.md` (Phase 5-6).
