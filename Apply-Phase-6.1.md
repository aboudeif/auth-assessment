# Apply Phase 6.1 — Postman v12 Native Git

This patch prepares the repository to migrate the existing Postman v2.1 collection into the v3 YAML format and to run only the approved core API folder with Postman CLI. It does not execute the migration or tests on your machine.

## 1. Apply the patch

From the repository root, extract this ZIP and overwrite the included files. Then run:

```bash
node --check scripts/postman.mjs
npm run format
npm run lint
npm run format:check
node -e "JSON.parse(require('node:fs').readFileSync('package.json', 'utf8'))"
```

## 2. Initialize Postman Native Git

Install Postman v12 and the CLI (`npm install -g postman-cli`) if needed, then verify `postman --version`. If `.postman/` does not already exist, first preview with `postman init --dry-run`, review the output, and then run `postman init` once from the repository root. Keep the generated local project configuration and agent guidance. Decline creating or connecting a new cloud workspace for this phase; cloud linking/sync is deliberately postponed until the local files and tests are reviewed. If `.postman/` already exists, inspect it and do not initialize it again.

## 3. Migrate the collection

```bash
npm run postman:migrate
npm run postman:verify
```

The migration script refuses to overwrite an existing target directory. It checks that the resulting `*.request.yaml` count matches the 31 requests in the existing v2.1 JSON export. This structural count is not a substitute for reviewing migrated request content.

## 4. Create the local-only environment

```bash
npm run postman:environment:init
```

Set `testPassword` in the generated local environment to a throwaway password that satisfies the backend's password policy. The local environment YAML is ignored by Git. Do not copy real credentials, session cookies, or production values into tracked files.

## 5. Lint and run the approved core folder only

Start MongoDB and the backend API, then run:

```bash
npm run postman:lint
npm run postman:test:core
```

The run explicitly selects `Core API and authentication flow`. The separate sign-in and sign-up rate-limit folders are not selected and must remain unrun until separately approved.

## Verification boundary

The patch was checked for JavaScript syntax and JSON validity. Postman CLI is not installed in the patch-building environment, so the real v2.1-to-v3 migration, Postman schema lint, cookie behavior, and HTTP collection run have not been claimed as completed. Capture and review the CLI outputs before committing.
