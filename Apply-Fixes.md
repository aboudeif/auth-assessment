# Phase 6 — OpenAPI exporter lint fix

This patch only updates `scripts/export-openapi.cjs`.

## Apply

Extract this archive into the repository root and overwrite the existing script:

```bash
unzip -o ../phase-6-lint-fix.zip
```

## Verify

```bash
npm run format
npm run lint
npm run typecheck --workspace @auth-assessment/backend
npm run test --workspace @auth-assessment/backend
```

The exporter keeps its CommonJS file extension and package script. It uses dynamic `import()` inside the async entry point to load Node built-ins without `require()`, and names the timeout and JSON indentation values as constants.
