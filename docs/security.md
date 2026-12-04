# Security

Decisions live in ADR-003. This page maps threats to controls and planned verification. Phase 4 E2E coverage is not implemented yet; do not treat the planned tests below as passing evidence.

| Threat                                  | Control                                                                                                                                                                               | Planned verification (Phase 4)                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Password disclosure                     | Argon2id, unique salt, never logged or returned                                                                                                                                       | unit + e2e leakage test, Postman assertion       |
| Brute force                             | Throttler on `/auth/*`                                                                                                                                                                | e2e rate-limit test                              |
| Account enumeration (sign-in)           | Generic 401, dummy Argon2 verify                                                                                                                                                      | e2e timing-shape + response equality             |
| Account enumeration (sign-up)           | Accepted trade-off, rate limited, documented                                                                                                                                          | ADR-003                                          |
| Script reading the session cookie       | HttpOnly cookie prevents direct JavaScript access to the cookie value; it does not prevent injected script from issuing authenticated actions. Frontend XSS controls remain required. | cookie-attribute test + frontend security review |
| Stolen token after logout               | Server-side deletion                                                                                                                                                                  | e2e: old cookie rejected                         |
| Expired but undeleted session           | Guard checks expiry itself                                                                                                                                                            | e2e with fake `Clock`                            |
| Idle / absolute timeout bypass          | Both enforced in guard                                                                                                                                                                | e2e with fake `Clock`                            |
| CSRF                                    | SameSite=Strict, Origin allowlist check, JSON only                                                                                                                                    | e2e: bad/missing Origin rejected                 |
| NoSQL injection                         | DTO validation, whitelist, string-only fields                                                                                                                                         | e2e: object payload rejected                     |
| Mass assignment                         | `whitelist` + `forbidNonWhitelisted`                                                                                                                                                  | e2e: unexpected property rejected                |
| Duplicate signup race                   | Unique index, handle E11000                                                                                                                                                           | concurrent signup test                           |
| Info leakage in errors                  | Global filter, no stacks or DB errors                                                                                                                                                 | e2e                                              |
| Oversized bodies / slow request uploads | Body limit and Node HTTP request-receive timeout (limits receiving the full request; does not limit handler or database execution time)                                               | e2e                                              |
| Clickjacking / sniffing                 | Helmet headers, CSP                                                                                                                                                                   | header test                                      |

## Logging

Structured (pino) with request IDs. Log auth success/failure and security events. Never log
passwords, raw tokens, token hashes.

## Dependencies

Lockfile committed, `npm ci` in CI, `npm audit` reviewed before release.

## Privacy

See `privacy.md`.

## Not implemented (future work)

MFA, password reset, logout-everywhere (needs `sessions.userId` index), CSRF token for
cross-site deployments.
