# Requirements overview

The authoritative and complete technical baseline is [`technical-requirements.md`](technical-requirements.md), revision 1.2. It combines the original assessment, the agreed engineering standards, architecture decisions, acceptance criteria, testing expectations, and delivery boundaries.

## Current localization scope

- English (`en`) is the only active and required application locale.
- User-facing text remains externalized in `frontend/src/shared/i18n/locales/en/translation.json` and accessed through semantic i18next keys.
- Locale resources and direction metadata are registered centrally in `frontend/src/shared/i18n/locale-registry.ts`.
- Future locales can be registered by adding a translation resource and a registry entry; feature components, hooks, and services must not gain locale-specific branches. Activating a newly registered locale later also requires an explicit default-locale or user-selection policy.
- Arabic translations, a language switcher, and active RTL behavior are optional future enhancements, not current acceptance requirements.

Do not use this overview as a replacement for the normative requirements in `technical-requirements.md`.
