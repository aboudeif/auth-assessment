# Frontend Developer Guide

The frontend is a React + TypeScript single-page application built with Vite. It implements the complete assessment authentication flow and uses the backend's opaque, server-side session cookie. The frontend is delivered as one complete implementation phase; the file structure below describes responsibilities rather than separate delivery phases.

## Technology

- React + TypeScript
- Vite
- React Router
- TanStack Query for server state
- React Hook Form + Zod for forms and validation
- i18next + react-i18next with English active and a centralized locale registry
- Tailwind CSS 4
- Vitest + React Testing Library + happy-dom

## Run locally

Use the Node version pinned at the repository root:

```bash
nvm install
nvm use
npm ci
cp -n frontend/.env.example frontend/.env
```

The committed `frontend/.env.example` includes `VITE_API_BASE_URL=/api/v1`, `VITE_API_TIMEOUT_MS=10000`, and `DEV_API_PROXY_TARGET=http://localhost:3000`. `cp -n` does not overwrite an existing local file; check that these settings are present when reusing an older `.env`. The API base path remains same-origin and the browser only makes relative `/api/v1/...` requests.

Run the backend in one terminal:

```bash
cp -n backend/.env.example backend/.env
npm run db:up
npm run dev
```

Run the frontend in another terminal:

```bash
npm run dev:frontend
```

Open `http://localhost:5173`. The backend's development `CORS_ORIGINS` must include the exact origin `http://localhost:5173`.

## Folder ownership

```text
src/
├── app/
│   ├── providers/        # TanStack Query provider and query-client policy
│   └── routes/           # Route table, access guards, and route utilities
├── features/
│   └── authentication/
│       ├── api/          # Auth endpoint contract and response parsing
│       ├── components/   # Auth-specific layout and form-error mapping
│       ├── hooks/        # Sign-up, sign-in, and sign-out mutations
│       ├── model/        # /auth/me query and authentication view state
│       ├── pages/        # Sign-in, sign-up, and protected welcome pages
│       └── schemas/      # Zod schemas and shared-policy parity tests
└── shared/
    ├── api/              # Fetch client and stable error normalization
    ├── components/      # Reusable accessible form controls
    ├── config/           # Validated public browser configuration
    ├── i18n/             # i18next setup, locale registry and external locale resources
    └── styles/           # Tailwind entry point and global styles
```

Create folders when a concrete responsibility needs them; this layout is not a requirement to add empty abstraction layers.

## Routes

The source-controlled frontend authentication flow is shown in `docs/diagrams/frontend-auth-flow.mmd`.

| Route      | Access        | Behavior                                                      |
| ---------- | ------------- | ------------------------------------------------------------- |
| `/`        | Public entry  | Resolves the session and redirects to `/welcome` or `/signin` |
| `/signin`  | Guest only    | Sign-in form, including Remember me                           |
| `/signup`  | Guest only    | Account creation form; successful signup creates a session    |
| `/welcome` | Authenticated | Displays the required welcome message and sign-out action     |
| `*`        | Fallback      | Localized not-found page                                      |

The route guards use the TanStack Query result for `GET /auth/me`. They do not rely on a client-side boolean or duplicate authentication context. A pending query renders a loading state; `401 UNAUTHENTICATED` becomes an anonymous state; other failures render a retry state.

## Authentication API and session behavior

All requests use the same-origin base path from `VITE_API_BASE_URL` (normally `/api/v1`). The shared Fetch client:

- always uses `credentials: 'include'` and `cache: 'no-store'`;
- serializes JSON request bodies and accepts JSON responses;
- enforces the configured request timeout;
- normalizes documented API errors by stable `code` and optional field `details`;
- never displays or branches on the backend's English `message` field.

The feature service calls:

| Method | Path            | Expected result                                                    |
| ------ | --------------- | ------------------------------------------------------------------ |
| POST   | `/auth/signup`  | `201` and `{ "user": ... }`                                        |
| POST   | `/auth/signin`  | `200` and `{ "user": ... }`                                        |
| GET    | `/auth/me`      | `200` and `{ "user": ... }`; `401 UNAUTHENTICATED` means anonymous |
| POST   | `/auth/signout` | `204 No Content`                                                   |

After sign-up or sign-in, the frontend fetches `/auth/me` and waits for server verification before navigating to the protected page. Sign-out calls the backend first; only after a successful `204` does it clear the current-user query and navigate away. If sign-out fails, the authenticated query remains intact.

The raw session token is never read or stored by frontend code. It is only carried by the HttpOnly cookie. Do not add token storage to localStorage, sessionStorage, or JavaScript-readable cookies.

## Forms and validation

React Hook Form owns form state and submission. Zod schemas implement the agreed input policies for client feedback:

- Email is trimmed, lower-cased before submission, checked against the backend email pattern, and limited to 254 characters.
- Name is trimmed before submission and must contain 3–100 characters.
- New passwords must contain 8–128 characters, at least one Unicode letter, at least one Unicode decimal digit, and at least one non-letter/non-digit/non-whitespace character.
- Sign-in only requires a non-empty password; it deliberately does not reapply new-password complexity rules to existing credentials.

`test-fixtures/password-policy-cases.json` is imported by frontend schema tests and is also consumed by backend policy tests. Keep this fixture as the shared parity contract; do not create a second copied fixture.

Schemas return semantic validation codes. Translation resources turn these codes into field messages. All server field detail codes are mapped to their corresponding fields and translated; API-level errors are translated by stable error code. Submit buttons are disabled while a submission is pending.

## Localization readiness

English (`en`) is the only active locale in the current assessment. Its translation resource is `src/shared/i18n/locales/en/translation.json`; the central registry and direction metadata live in `src/shared/i18n/locale-registry.ts`. Use semantic keys and keep user-facing text out of components, hooks, services, and schemas. The application shell sets `document.documentElement.lang`, `dir`, and the document title from the active locale metadata. Use Tailwind logical utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `text-end`) for directional layout.

To register a future language, add its translation resource under `src/shared/i18n/locales/<locale>/` and register the resource, display name, and text direction in `locale-registry.ts`. To activate it, also choose an explicit default-locale or user-selection policy; the current assessment deliberately fixes English as the active locale. Do not add language-specific branches to feature components, hooks, or services. Missing keys fall back to English. Arabic translations, a language switcher, and RTL acceptance are optional future enhancements, not current assessment requirements.

The English `application.welcome` resource is exactly `Welcome to the application.` as required by the assessment.

## Configuration

`frontend/.env.example` documents public browser configuration:

- `VITE_API_BASE_URL`: same-origin path, normally `/api/v1`.
- `VITE_API_TIMEOUT_MS`: frontend request timeout in milliseconds.
- `DEV_API_PROXY_TARGET`: bare HTTP(S) origin read by Vite's development config only; because it has no `VITE_` prefix it is not exposed to browser code.

Never put secrets or server credentials in `VITE_*` variables. The Vite proxy forwards `/api` without path rewriting. `DEV_API_PROXY_TARGET` is required only in development; production builds are served behind the Nginx same-origin entry point.

## Security-header deployment boundary

The React application uses safe text rendering and does not inject HTML. Production Content Security Policy and other HTTP security headers are supplied by the hosting/reverse-proxy layer, not by client-side React code. The full-stack Nginx configuration in `../deploy/nginx/default.conf` applies a restrictive policy to the static SPA. It is a local HTTP configuration, not a TLS/production profile; production must terminate HTTPS and use the production cookie/proxy settings documented in `../docs/runtime-and-deployment.md`. The Vite development server is not a production security-header configuration.

## Styling, accessibility, and responsive behavior

Tailwind CSS 4 is loaded through the Vite plugin and the stylesheet import. The UI uses semantic landmarks, associated labels, correct input types and autocomplete values, keyboard-operable buttons/links, visible focus styles, `aria-invalid`, and `aria-describedby` for field errors. Loading and error feedback use status/alert semantics.

The source includes a manual English/LTR acceptance matrix for 320, 375, 768, 1024, and 1440 CSS pixels in `docs/frontend-acceptance.md`. These checks remain unchecked until they have been performed in a real browser. The authentication panel collapses to a single column below the large-screen breakpoint.

## Reusable component contracts

| Component          | Props and behavior                                                                                                                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `TextField`        | `id`, localized `label`, React Hook Form `registration`, optional `errorCode` and `describedBy`, and standard input attributes except `id`/`name`; associates help text and field errors with the input through `aria-describedby` and `aria-invalid`. |
| `SubmitButton`     | `pending`, localized `pendingLabel`, children, and standard button attributes; always submits the containing form and disables while pending or explicitly disabled.                                                                                   |
| `FormError`        | Optional `translationKey`; renders a localized assertive alert and falls back to the generic error resource.                                                                                                                                           |

Authentication-specific layout components remain private to the authentication feature and are not treated as a separate design-system API.

## Tests and quality gates

```bash
npm run typecheck --workspace @auth-assessment/frontend
npm run test --workspace @auth-assessment/frontend
npm run build --workspace @auth-assessment/frontend
npm run lint
npm run format:check
```

Frontend tests cover shared policy fixture parity (including Unicode digits and maximum boundaries), request credentials and error normalization, session restoration and loading, route protection, sign-up, sign-in with Remember me, pending/duplicate-submit behavior, sign-out, localized errors, field accessibility, not-found routing, English locale metadata, and safe i18n fallback.
