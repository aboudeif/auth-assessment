import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIRECTORY, '..');
const COLLECTION_DIR = path.join(ROOT, 'postman', 'collections', 'auth-assessment-api');
const PRIVATE_FILE_MODE = 0o600;
const EXIT_USAGE_ERROR = 2;
const JSON_INDENT_SPACES = 2;
const FOLDERS = new Map([
  ['core', 'Core API and authentication flow'],
  ['signup-rate-limit', 'Sign-up rate limit — run separately'],
  ['signin-rate-limit', 'Rate limit — run separately'],
]);

function requiredEnvironment(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing ${name}. Set it in the process environment; do not commit test credentials.`,
    );
  }
  return value;
}

function run() {
  const suiteName = process.argv[2] ?? 'core';
  const folder = FOLDERS.get(suiteName);
  if (!folder) {
    process.stderr.write(
      `Unknown suite "${suiteName}". Choose one of: ${[...FOLDERS.keys()].join(', ')}.\n`,
    );
    return EXIT_USAGE_ERROR;
  }

  const values = {
    baseUrl: requiredEnvironment('POSTMAN_BASE_URL'),
    noCookieBaseUrl: requiredEnvironment('POSTMAN_NO_COOKIE_BASE_URL'),
    frontendOrigin: requiredEnvironment('POSTMAN_FRONTEND_ORIGIN'),
    testName: process.env.POSTMAN_TEST_NAME?.trim() || 'CI Test User',
    testPassword: requiredEnvironment('POSTMAN_TEST_PASSWORD'),
  };

  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'auth-assessment-postman-'));
  const environmentPath = path.join(temporaryDirectory, 'runtime.environment.json');
  const environment = {
    id: randomUUID(),
    name: 'Auth Assessment Temporary Run',
    values: Object.entries(values).map(([key, value]) => ({
      key,
      value,
      type: key === 'testPassword' ? 'secret' : 'default',
      enabled: true,
    })),
    _postman_variable_scope: 'environment',
    _postman_exported_using: 'Postman/12',
  };

  try {
    const environmentJson = `${JSON.stringify(environment, null, JSON_INDENT_SPACES)}\n`;
    fs.writeFileSync(environmentPath, environmentJson, {
      encoding: 'utf8',
      mode: PRIVATE_FILE_MODE,
      flag: 'wx',
    });

    const executable = process.platform === 'win32' ? 'postman.cmd' : 'postman';
    const args = [
      'collection',
      'run',
      path.relative(ROOT, COLLECTION_DIR),
      '--environment',
      environmentPath,
      '-i',
      folder,
    ];
    const result = spawnSync(executable, args, {
      cwd: ROOT,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });

    if (result.error) {
      process.stderr.write(`Could not start Postman CLI: ${result.error.message}\n`);
      return 1;
    }

    return result.status ?? 1;
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}

try {
  process.exitCode = run();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
