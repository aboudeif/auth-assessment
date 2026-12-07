# Security

Decisions live in ADR-003. The HTTP E2E suite is implemented under `backend/test/e2e/`, and the Postman collection is maintained in both the canonical Native Git YAML format and a v2.1 JSON interchange export. Re-run the documented commands against the current checkout and target Node.js version before submission; the presence of a test is not evidence that it passed. The table maps controls to automated coverage and explicitly identifies checks that still need dedicated verification.

| Threat                                  | Control                                                                                                                                                                               | Automated coverage / remaining verification                                                             |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Password disclosure                     | Argon2id, unique salt, never logged or returned                                                                                                                                       | unit + E2E leakage test, Postman assertion                                                 |
| Brute force                             | Endpoint-specific Throttler on sign-up and sign-in                                                                                                                                                                | E2E rate-limit test                                                                        |
| Account enumeration (sign-in)           | Generic 401, dummy Argon2 verify                                                                                                                                                      | E2E response equality; timing equivalence is not asserted                                  |
| Account enumeration (sign-up)           | Accepted trade-off, rate limited, documented                                                                                                                                          | ADR-003                                                                                    |
| Script reading the session cookie       | HttpOnly cookie prevents direct JavaScript access to the cookie value; it does not prevent injected script from issuing authenticated actions. Frontend XSS controls remain required. | cookie-attribute test + frontend security review                                           |
| Stolen token after logout               | Server-side deletion                                                                                                                                                                  | HTTP E2E: old cookie rejected                                                                   |
| Expired but undeleted session           | Guard checks expiry itself                                                                                                                                                            | HTTP E2E with fake `Clock`                                                                      |
| Idle / absolute timeout bypass          | Both enforced in guard                                                                                                                                                                | HTTP E2E with fake `Clock`                                                                      |
| CSRF                                    | SameSite=Strict, Origin allowlist check, JSON only                                                                                                                                    | HTTP E2E: bad/missing Origin rejected                                                           |
| NoSQL injection                         | DTO validation, whitelist, string-only fields                                                                                                                                         | HTTP E2E: object payload rejected                                                               |
| Mass assignment                         | `whitelist` + `forbidNonWhitelisted`                                                                                                                                                  | HTTP E2E: unexpected property rejected                                                          |
| Duplicate signup race                   | Unique index, handle E11000                                                                                                                                                           | E2E concurrent signup test + repository integration test                                   |
| Info leakage in errors                  | Global filter, no stacks or DB errors                                                                                                                                                 | E2E                                                                                        |
| Oversized bodies / slow request uploads | Body limit and Node HTTP request-receive timeout (limits receiving the full request; does not limit handler or database execution time)                                               | E2E oversized-body test; slow-upload behavior still needs a dedicated test                 |
| Clickjacking / sniffing                 | Helmet headers, CSP                                                                                                                                                                   | E2E checks X-Content-Type-Options and X-Frame-Options; CSP policy needs separate assertion |

## Logging

Structured (pino) with request IDs. Log auth success/failure and security events. Never log
passwords, raw tokens, token hashes.

## Dependencies and advisory policy

The lockfile is committed and CI uses `npm ci`. CI applies two explicit audit gates, defined in `.github/workflows/ci.yml`:

- `npm audit --omit=dev --audit-level=moderate` blocks moderate-or-higher findings in production dependencies.
- `npm audit --audit-level=high` blocks high-or-critical findings across the complete dependency graph, including build/test tooling.

No other audit gate runs in CI. Do not claim a threshold or scope beyond these two commands.

The full audit output supplied during the review reported 21 moderate entries, with the reported dependency paths centered on `glob` / `minimatch` through `@nestjs/cli` and Jest tooling. npm proposed resolving this through `npm audit fix --force`, which would upgrade `@nestjs/cli` to major version 12. That breaking upgrade was not applied blindly. The two CI gates make the runtime-versus-tooling boundary explicit: the moderate tooling advisories pass the full-tree gate (which only blocks high-or-critical findings) and do not touch the production-only gate, so they do not fail the workflow; if the production-only audit reports a finding, the workflow fails and it must be resolved or separately assessed before accepting the risk. Revisit the tooling advisories when compatible upstream patches or a deliberate Nest/Jest upgrade are available. Do not describe the full dependency graph as vulnerability-free while these moderate findings remain.

Run `npm audit` locally before submission and review the complete output, not only the CI threshold result.

## Privacy

See `privacy.md`.

## Not implemented (future work)

MFA, password reset, logout-everywhere (needs `sessions.userId` index), CSRF token for
cross-site deployments.
