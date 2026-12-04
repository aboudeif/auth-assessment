# Frontend

React + TypeScript + Vite workspace placeholder. The UI, routes, components, hooks, services,
i18n resources and frontend tests have not been implemented yet; they are planned for Phase 5.

The development API is intended to be accessed through a same-origin proxy path (`/api/v1`).
Do not store the opaque session token in JavaScript-accessible storage. Browser requests must
include credentials so the browser can send the HttpOnly session cookie.
