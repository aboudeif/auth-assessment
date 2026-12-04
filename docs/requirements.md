# Requirements

Source: "Full Stack Test Task" plus the team engineering standards.

## Functional

| ID   | Requirement                         | Acceptance criteria                                                                   |
| ---- | ----------------------------------- | ------------------------------------------------------------------------------------- |
| FR-1 | Sign up with email, name, password  | Valid payload creates a user and signs them in; response never contains password data |
| FR-2 | Email validation                    | Valid email format; normalised (trim, lower-case); unique                             |
| FR-3 | Name validation                     | At least 3 characters after trim                                                      |
| FR-4 | Password validation                 | At least 8 characters, one letter, one number, one special character                  |
| FR-5 | Sign in with email and password     | Valid credentials create a session; any failure returns the same generic error        |
| FR-6 | Application page                    | Shows "Welcome to the application." (via i18n key)                                    |
| FR-7 | Logout (optional in task, included) | Session is revoked server-side; old cookie no longer works                            |
| FR-8 | Protected endpoint                  | `GET /api/v1/auth/me` returns the current user, 401 otherwise                         |

## Non-functional

- Security: see `security.md` and ADR-003.
- Validation on both sides; backend is authoritative; shared fixtures keep them consistent.
- i18n English and Arabic (RTL/LTR); mobile-first; WCAG 2.2 AA as target.
- Configuration validated at startup; no hardcoded values or messages.
- Versioned API, OpenAPI/Swagger, Postman collection, CI.
- Bonus items covered: logging, error handling, tests, CI, API docs.

## Deliverables

Public repo with README, `AI.md` (mandatory), `.env.example`, docs, tests.

## Out of scope (documented, not implemented)

MFA, forgot password, roles/permissions, Redis, microservices, SEO/GEO for private pages.
