import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import yaml from 'js-yaml';

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIRECTORY, '..');
const SOURCE_COLLECTION = path.join(ROOT, 'docs', 'postman', 'auth-api.collection.json');
const COLLECTION_DIR = path.join(ROOT, 'postman', 'collections', 'auth-assessment-api');
const ENVIRONMENTS_DIR = path.join(ROOT, 'postman', 'environments');
const LOCAL_ENVIRONMENT_FILE = path.join(
  ENVIRONMENTS_DIR,
  'auth-assessment-local.environment.yaml',
);
const CORE_FOLDER = 'Core API and authentication flow';
const EXPECTED_COLLECTION_SCHEMA = '/collection/v2.1.0/collection.json';
const EXIT_CODE_USAGE_ERROR = 2;

function log(message) {
  process.stdout.write(`${message}\n`);
}

function logError(message) {
  process.stderr.write(`${message}\n`);
}

function displayPath(targetPath) {
  return path.relative(ROOT, targetPath).split(path.sep).join('/');
}

function runPostman(args) {
  const executable = process.platform === 'win32' ? 'postman.cmd' : 'postman';
  const result = spawnSync(executable, args, {
    cwd: ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.error) {
    if (result.error.code === 'ENOENT') {
      logError(
        'Postman CLI was not found. Install the Postman CLI and make sure `postman` is available on PATH.',
      );
    } else {
      logError(`Could not start Postman CLI: ${result.error.message}`);
    }
    process.exitCode = 1;
    return false;
  }

  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
    return false;
  }

  return true;
}

function findRequestFiles(directory) {
  if (!fs.existsSync(directory)) {
    return [];
  }

  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return findRequestFiles(entryPath);
    }
    return entry.isFile() && entry.name.endsWith('.request.yaml') ? [entryPath] : [];
  });
}

function readSourceCollection() {
  if (!fs.existsSync(SOURCE_COLLECTION)) {
    throw new Error(`Missing source collection: ${displayPath(SOURCE_COLLECTION)}`);
  }

  const collection = JSON.parse(fs.readFileSync(SOURCE_COLLECTION, 'utf8'));
  if (!collection.info?.schema?.endsWith(EXPECTED_COLLECTION_SCHEMA)) {
    throw new Error('The source collection is not a Postman Collection v2.1 export.');
  }
  return collection;
}

function normalizeLineEndings(value) {
  return String(value ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

function normalizeHeadersFromJson(headers = []) {
  return Object.fromEntries(
    headers
      .filter((header) => header.disabled !== true)
      .map((header) => [String(header.key).toLowerCase(), String(header.value)])
      .sort(([left], [right]) => left.localeCompare(right)),
  );
}

function normalizeHeadersFromYaml(headers = {}) {
  return Object.fromEntries(
    Object.entries(headers)
      .map(([key, value]) => [String(key).toLowerCase(), String(value)])
      .sort(([left], [right]) => left.localeCompare(right)),
  );
}

function normalizeJsonBody(content, bodyType) {
  if (content === null || content === undefined) return null;
  const normalized = normalizeLineEndings(content);
  if (bodyType === 'json') {
    try {
      return JSON.stringify(JSON.parse(normalized));
    } catch (error) {
      throw new Error(`Invalid JSON request body in Postman source: ${error.message}`);
    }
  }
  return normalized;
}

function normalizeScriptsFromJson(events = []) {
  const scripts = {};
  for (const event of events) {
    const key =
      event.listen === 'prerequest'
        ? 'beforeRequest'
        : event.listen === 'test'
          ? 'afterResponse'
          : event.listen;
    scripts[key] = normalizeLineEndings((event.script?.exec ?? []).join('\n'));
  }
  return scripts;
}

function normalizeScriptsFromYaml(scripts = []) {
  return Object.fromEntries(
    scripts.map((script) => [script.type, normalizeLineEndings(script.code)]),
  );
}

function normalizeJsonRequest(item) {
  const request = item.request;
  const body = request.body ?? null;
  const bodyType = body?.options?.raw?.language ?? (body ? 'text' : null);
  return {
    method: request.method,
    url: request.url,
    description: request.description ?? '',
    headers: normalizeHeadersFromJson(request.header ?? []),
    body: body
      ? {
          type: bodyType,
          content: normalizeJsonBody(body.raw ?? '', bodyType),
        }
      : null,
    scripts: normalizeScriptsFromJson(item.event ?? []),
  };
}

function normalizeYamlRequest(request) {
  const body = request.body ?? null;
  return {
    method: request.method,
    url: request.url,
    description: request.description ?? '',
    headers: normalizeHeadersFromYaml(request.headers ?? {}),
    body: body
      ? {
          type: body.type,
          content: normalizeJsonBody(body.content ?? '', body.type),
        }
      : null,
    scripts: normalizeScriptsFromYaml(request.scripts ?? []),
  };
}

function collectJsonRequests(items = [], folders = [], requests = new Map()) {
  for (const item of items) {
    if (Array.isArray(item.item)) {
      collectJsonRequests(item.item, [...folders, item.name], requests);
      continue;
    }
    if (item.request) {
      const requestPath = [...folders, item.name].join('/');
      if (requests.has(requestPath)) {
        throw new Error(`Duplicate request path in v2.1 source: ${requestPath}`);
      }
      requests.set(requestPath, normalizeJsonRequest(item));
    }
  }
  return requests;
}

function collectYamlRequests(files) {
  const requests = new Map();
  for (const file of files) {
    const relative = path.relative(COLLECTION_DIR, file).split(path.sep).join('/');
    const requestPath = relative.replace(/\.request\.yaml$/u, '');
    let parsed;
    try {
      parsed = yaml.load(fs.readFileSync(file, 'utf8'));
    } catch (error) {
      throw new Error(`Could not parse ${displayPath(file)}: ${error.message}`);
    }
    if (!parsed || parsed.$kind !== 'http-request') {
      throw new Error(`Unexpected Postman resource kind in ${displayPath(file)}.`);
    }
    if (requests.has(requestPath)) {
      throw new Error(`Duplicate request path in v3 collection: ${requestPath}`);
    }
    requests.set(requestPath, normalizeYamlRequest(parsed));
  }
  return requests;
}

function verifyMigration() {
  const collection = readSourceCollection();
  if (!fs.existsSync(COLLECTION_DIR)) {
    throw new Error(
      `Migrated collection folder is missing: ${displayPath(COLLECTION_DIR)}. Run ` +
        '`npm run postman:migrate` first.',
    );
  }

  const sourceRequests = collectJsonRequests(collection.item);
  const yamlFiles = findRequestFiles(COLLECTION_DIR);
  const migratedRequests = collectYamlRequests(yamlFiles);
  const sourcePaths = [...sourceRequests.keys()].sort();
  const migratedPaths = [...migratedRequests.keys()].sort();

  if (!isDeepStrictEqual(sourcePaths, migratedPaths)) {
    const missing = sourcePaths.filter((requestPath) => !migratedRequests.has(requestPath));
    const unexpected = migratedPaths.filter((requestPath) => !sourceRequests.has(requestPath));
    throw new Error(
      `Postman request inventory mismatch. Missing v3 requests: ${missing.join(', ') || 'none'}. ` +
        `Unexpected v3 requests: ${unexpected.join(', ') || 'none'}.`,
    );
  }

  const differences = [];
  for (const requestPath of sourcePaths) {
    const source = sourceRequests.get(requestPath);
    const migrated = migratedRequests.get(requestPath);
    for (const field of ['method', 'url', 'description', 'headers', 'body', 'scripts']) {
      if (!isDeepStrictEqual(source[field], migrated[field])) {
        differences.push(`${requestPath}: ${field}`);
      }
    }
  }

  if (differences.length > 0) {
    throw new Error(
      `Postman v2.1/v3 content parity failed (${differences.length} differences):\n- ` +
        differences.join('\n- '),
    );
  }

  log(
    `Postman migration verified: ${sourceRequests.size} requests match by path, method, URL, description, headers, body, and scripts.`,
  );
  return true;
}

function migrateCollection() {
  readSourceCollection();
  if (fs.existsSync(COLLECTION_DIR)) {
    throw new Error(
      `Refusing to overwrite ${displayPath(COLLECTION_DIR)}. Review or back up the existing folder, ` +
        'then remove it deliberately before retrying.',
    );
  }

  fs.mkdirSync(path.dirname(COLLECTION_DIR), { recursive: true });
  log(`Migrating ${displayPath(SOURCE_COLLECTION)} to Postman Collection Format v3...`);
  if (
    !runPostman([
      'collection',
      'migrate',
      displayPath(SOURCE_COLLECTION),
      '--output',
      displayPath(COLLECTION_DIR),
    ])
  ) {
    return false;
  }

  verifyMigration();
  return true;
}

function initializeLocalEnvironment() {
  fs.mkdirSync(ENVIRONMENTS_DIR, { recursive: true });
  if (fs.existsSync(LOCAL_ENVIRONMENT_FILE)) {
    log(`Local environment already exists: ${displayPath(LOCAL_ENVIRONMENT_FILE)}`);
    return true;
  }

  log('Creating a local-only Postman environment...');
  if (!runPostman(['environment', 'new', 'auth-assessment-local'])) {
    return false;
  }

  if (!fs.existsSync(LOCAL_ENVIRONMENT_FILE)) {
    throw new Error(
      `Postman CLI did not create the expected file: ${displayPath(LOCAL_ENVIRONMENT_FILE)}. ` +
        'Check the CLI output and confirm the default environment filename for your installed CLI version.',
    );
  }

  const values = [
    ['baseUrl', 'http://localhost:3000'],
    ['noCookieBaseUrl', 'http://127.0.0.1:3000'],
    ['frontendOrigin', 'http://localhost:5173'],
    ['testName', 'Postman Test User'],
  ];

  for (const [key, value] of values) {
    if (
      !runPostman([
        'environment',
        'var',
        'set',
        key,
        value,
        '--environment',
        displayPath(LOCAL_ENVIRONMENT_FILE),
      ])
    ) {
      return false;
    }
  }

  log(`Created ${displayPath(LOCAL_ENVIRONMENT_FILE)}.`);
  log(
    'Set testPassword in this local environment to a throwaway password that satisfies the backend policy.',
  );
  log('Do not commit this local environment file; it is excluded by .gitignore.');
  return true;
}

function lintPostmanResources() {
  verifyMigration();
  if (!fs.existsSync(LOCAL_ENVIRONMENT_FILE)) {
    throw new Error(
      `Local environment is missing: ${displayPath(LOCAL_ENVIRONMENT_FILE)}. ` +
        'Run `npm run postman:environment:init` and set testPassword before linting.',
    );
  }

  if (
    !runPostman(['collection', 'lint', displayPath(COLLECTION_DIR), '--fail-severity', 'warning'])
  ) {
    return false;
  }

  return runPostman([
    'environment',
    'lint',
    displayPath(LOCAL_ENVIRONMENT_FILE),
    '--fail-severity',
    'warning',
  ]);
}

function runCoreTests() {
  verifyMigration();
  if (!fs.existsSync(LOCAL_ENVIRONMENT_FILE)) {
    throw new Error(
      `Local environment is missing: ${displayPath(LOCAL_ENVIRONMENT_FILE)}. ` +
        'Run `npm run postman:environment:init` and set testPassword first.',
    );
  }

  log(`Running only the "${CORE_FOLDER}" folder. Rate-limit folders will not be selected.`);
  return runPostman([
    'collection',
    'run',
    displayPath(COLLECTION_DIR),
    '--environment',
    displayPath(LOCAL_ENVIRONMENT_FILE),
    '-i',
    CORE_FOLDER,
  ]);
}

function main() {
  const command = process.argv[2];
  const actions = {
    migrate: migrateCollection,
    verify: verifyMigration,
    'environment:init': initializeLocalEnvironment,
    lint: lintPostmanResources,
    'test:core': runCoreTests,
  };

  if (!actions[command]) {
    logError('Usage: node scripts/postman.mjs <migrate|verify|environment:init|lint|test:core>');
    process.exitCode = EXIT_CODE_USAGE_ERROR;
    return;
  }

  try {
    actions[command]();
  } catch (error) {
    logError(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

main();
