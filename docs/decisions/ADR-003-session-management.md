# ADR-003: Session management — opaque server-side sessions in a hardened cookie

- Status: Accepted
- Date: 2026-12-04

## Context

Browser-based app. Standards (section 12) require an explicit transport decision (not
localStorage), real revocation on logout, idle and absolute timeouts, and no assumption that JWT
provides revocation.

## Problem

Choose the session mechanism and define its lifecycle, storage, cookie, CSRF and timing behaviour.

## Options considered

1. Stateless JWT in an httpOnly cookie. Logout only clears the cookie; a stolen token stays valid
   until expiry. Real revocation needs server state, which removes the main benefit.
2. JWT access + rotating refresh tokens. Correct but heavy for this scope; needs reuse detection
   and concurrent-refresh handling.
3. Opaque random session token, hashed in MongoDB, carried in an httpOnly cookie.

## Decision

Option 3.

Lifecycle

1. Sign-in creates 32 random bytes (CSPRNG) via the `SessionTokenGenerator` port.
2. The raw token goes only to the browser (cookie). MongoDB stores its SHA-256 hash.
   SHA-256 is appropriate here because the token is high-entropy; passwords use Argon2id.
3. Every protected request: look up by `tokenHash`; the guard itself enforces idle expiry,
   absolute expiry, revocation and that the user still exists. TTL index is cleanup only
   (MongoDB deletes asynchronously and not exactly on time).
4. `lastActivityAt` is refreshed at most once per `SESSION_ACTIVITY_TOUCH_INTERVAL_SECONDS` to
   avoid a write per request.
5. Logout deletes the session record and clears the cookie with matching attributes.
6. A new token is issued at every sign-in (no fixation).

Timeouts (all configuration, defaults)

- Normal: idle 30 min, absolute 8 h.
- Remember me: idle 7 d, absolute 30 d.
  Session record: `tokenHash`, `userId`, `createdAt`, `lastActivityAt`, `expiresAt`
  (= min(idle expiry, absolute expiry), the TTL field), `absoluteExpiresAt`, `rememberMe`.

Cookie
`HttpOnly`, `Secure` in production, `SameSite=Strict`, `Path=/`, no `Domain`, name `__Host-sid`
in production (requires HTTPS) and `sid` in plain-http dev (name is configuration),
normal sessions use a browser-session cookie; "remember me" sessions use a persistent cookie
whose expiry equals the absolute limit. The server enforces both regardless of the cookie.

CSRF / CORS
Supported topology: same origin (frontend calls relative `/api/v1`; Vite proxy in dev, nginx in
Docker). Mutating requests must carry an allowed `Origin`; missing `Origin` is rejected (403), so
non-browser clients (curl, Postman) must send one explicitly. Bodies are parsed only for
`application/json`; other content types arrive empty and fail validation. GET never mutates. CORS uses an explicit allowlist with
credentials and never a wildcard. A CSRF token is not added; revisit if frontend and API are
deployed on different sites.

Authentication behaviour

- Sign-in failure is always 401 `INVALID_CREDENTIALS` with the same body.
- Unknown email still runs one Argon2id verification against a dummy hash generated at startup
  with the same parameters.
- Sign-up returns 409 `EMAIL_ALREADY_EXISTS`. This reveals account existence; accepted trade-off
  because the assessment UX needs a clear duplicate message, mitigated by rate limiting.
- Argon2id: memory 19 456 KiB, time cost 2, parallelism 1 (OWASP minimum), configurable.
- Never log passwords, raw tokens or token hashes.

Indexes
`users.email` unique, `sessions.tokenHash` unique, `sessions.expiresAt` TTL.
No `sessions.userId` index yet: no feature queries by user. Add it when "log out everywhere" or
password change is implemented.

## Advantages

- Immediate, real revocation; full control of timeouts.
- No signing secret to leak or rotate.
- No extra infrastructure (no Redis).

## Disadvantages

- One database lookup per protected request (indexed; acceptable at this scale).
- Cookie `__Host-` and `SameSite=Strict` constrain deployment to same-site topologies.

## Consequences

- Guard logic and timeouts are covered by tests using the `Clock` port: expired-but-not-deleted,
  revoked, idle timeout, absolute timeout, tampered token, missing cookie.
- Remember me is a longer session policy, never password storage; browsers' password managers
  handle autofill via correct `autocomplete` attributes.
