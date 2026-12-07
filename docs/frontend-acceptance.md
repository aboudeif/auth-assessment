# Frontend Browser Acceptance Checklist

This checklist records manual checks that cannot be proven by TypeScript compilation or component tests alone. Leave items unchecked until they have been performed in a real browser against the running application. English (`en`, LTR) is the only active locale in the current assessment scope.

## Viewport matrix

For each viewport, verify that the English/LTR UI has no horizontal scrolling, clipped controls, overlapping text, or inaccessible actions.

| CSS viewport width | English / LTR |
| -----------------: | :------------: |
|                320 |      [ ]       |
|                375 |      [ ]       |
|                768 |      [ ]       |
|               1024 |      [ ]       |
|               1440 |      [ ]       |

## Keyboard and assistive-technology checks

- [ ] All links, buttons, inputs, and the Remember me checkbox are keyboard operable.
- [ ] Focus remains visible while tabbing through the header, form, and footer.
- [ ] Input labels and autocomplete purposes are announced correctly.
- [ ] Invalid fields expose `aria-invalid` and an associated `aria-describedby` message.
- [ ] Session-loading and form-error feedback are announced through status/alert semantics.
- [ ] Submit controls expose their pending state and cannot be activated repeatedly while pending.

## Authentication browser flow

- [ ] A fresh browser profile opens the sign-in route after `/auth/me` returns `401 UNAUTHENTICATED`.
- [ ] Sign-up creates an account, sets the HttpOnly session cookie, and opens the protected welcome page only after `/auth/me` verifies it.
- [ ] Sign-in works with Remember me unchecked and checked.
- [ ] Refreshing `/welcome` restores the user from `/auth/me` without browser token storage.
- [ ] Sign-out waits for the `204` response, clears client query state, and prevents reuse of the revoked session.
- [ ] API and cookie requests remain same-origin through either Vite (`http://localhost:5173/api`) or the full-stack Nginx origin (`http://localhost:8080/api`).

## Security and browser inspection

- [ ] The session cookie is HttpOnly, SameSite=Strict, Path=/, host-only, and uses the expected development name.
- [ ] No auth token or secret is stored in localStorage, sessionStorage, or JavaScript-readable cookies.
- [ ] The browser console contains no unhandled errors or warnings during the core flow.
- [ ] The Network panel shows only relative `/api/v1/...` browser requests, not direct calls to the backend port.
- [ ] The document language is `en` and direction is `ltr` for the current assessment locale.

A checked item is evidence only for the environment and browser in which it was actually tested. The Docker Nginx SPA response must include CSP and browser security headers; production HTTPS/HSTS and the production `__Host-sid` cookie must be verified at the deployed TLS edge. Adding another locale or RTL behavior requires a separate acceptance pass for that locale; it is not a current release blocker.
