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

## Backend modules

```text
backend/src/
├── shared/errors/           # stable error codes + CodedError base (no HTTP knowledge)
├── config/                  # typed config + startup validation (Phase 2)
├── common/                  # exception filter, request id, logging (Phase 3)
└── modules/
    ├── users/domain/        # User, UserRepository, credentials policy, errors
    └── auth/
        ├── domain/          # Session, SessionRepository, session timeout policy
        ├── application/     # use cases, SessionIssuer, ports (hasher, token generator, clock)
        ├── infrastructure/  # Mongoose repos, Argon2id, crypto, clock (Phase 2)
        └── presentation/    # controllers (v1), DTOs, session guard, filter (Phase 3)
```

Use cases: `SignUp`, `SignIn`, `SignOut`, `AuthenticateSession`.

Error layering: `PolicyViolationError`, `EmailAlreadyExistsError` (users/domain, declared by the
repository contract); `InvalidCredentialsError`, `UnauthenticatedError` (auth/application).
HTTP status mapping happens only in the presentation filter.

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
