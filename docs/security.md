# Security

Decisions live in ADR-003. This page maps threats to controls and to the tests that prove them.

| Threat                           | Control                                            | Verified by                                |
| -------------------------------- | -------------------------------------------------- | ------------------------------------------ |
| Password disclosure              | Argon2id, unique salt, never logged or returned    | unit + e2e leakage test, Postman assertion |
| Brute force                      | Throttler on `/auth/*`                             | e2e rate-limit test                        |
| Account enumeration (sign-in)    | Generic 401, dummy Argon2 verify                   | e2e timing-shape + response equality       |
| Account enumeration (sign-up)    | Accepted trade-off, rate limited, documented       | ADR-003                                    |
| Session theft by XSS             | HttpOnly cookie, no token in JS or storage         | cookie-attribute test                      |
| Stolen token after logout        | Server-side deletion                               | e2e: old cookie rejected                   |
| Expired but undeleted session    | Guard checks expiry itself                         | e2e with fake `Clock`                      |
| Idle / absolute timeout bypass   | Both enforced in guard                             | e2e with fake `Clock`                      |
| CSRF                             | SameSite=Strict, Origin allowlist check, JSON only | e2e: bad/missing Origin rejected           |
| NoSQL injection                  | DTO validation, whitelist, string-only fields      | e2e: object payload rejected               |
| Mass assignment                  | `whitelist` + `forbidNonWhitelisted`               | e2e: unexpected property rejected          |
| Duplicate signup race            | Unique index, handle E11000                        | concurrent signup test                     |
| Info leakage in errors           | Global filter, no stacks or DB errors              | e2e                                        |
| Oversized bodies / slow requests | Body limit, request timeout (config)               | e2e                                        |
| Clickjacking / sniffing          | Helmet headers, CSP                                | header test                                |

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
