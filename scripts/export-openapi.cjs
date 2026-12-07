'use strict';

const DEFAULT_SOURCE_URL = 'http://localhost:3000/api/docs-json';
const REQUEST_TIMEOUT_MS = 10_000;
const JSON_INDENT_SPACES = 2;
const REQUIRED_OPERATIONS = [
  ['post', '/api/v1/auth/signup'],
  ['post', '/api/v1/auth/signin'],
  ['post', '/api/v1/auth/signout'],
  ['get', '/api/v1/auth/me'],
  ['get', '/api/v1/health'],
];

async function main() {
  const { mkdir, writeFile } = await import('node:fs/promises');
  const { dirname, resolve } = await import('node:path');
  const outputPath = resolve(process.cwd(), 'docs/api/openapi.json');
  const sourceUrl = process.env.OPENAPI_SOURCE_URL || DEFAULT_SOURCE_URL;
  const response = await fetch(sourceUrl, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Nest Swagger endpoint returned HTTP ${response.status}: ${sourceUrl}`);
  }

  const document = await response.json();
  assertOpenApiDocument(document);
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(document, null, JSON_INDENT_SPACES)}\n`, 'utf8');

  process.stdout.write(
    `OpenAPI document exported from ${sourceUrl} to docs/api/openapi.json (${Object.keys(document.paths).length} paths).\n`,
  );
}

function assertOpenApiDocument(document) {
  if (!isRecord(document) || typeof document.openapi !== 'string' || !isRecord(document.paths)) {
    throw new Error('The response is not a valid OpenAPI document.');
  }

  const missing = REQUIRED_OPERATIONS.filter(([method, path]) => {
    const pathItem = document.paths[path];
    return !isRecord(pathItem) || !isRecord(pathItem[method]);
  });

  if (missing.length > 0) {
    throw new Error(
      `The generated OpenAPI document is missing required operations: ${missing
        .map(([method, path]) => `${method.toUpperCase()} ${path}`)
        .join(', ')}`,
    );
  }

  const schemes = document.components?.securitySchemes;
  const hasCookieAuth =
    isRecord(schemes) &&
    Object.values(schemes).some(
      (scheme) => isRecord(scheme) && scheme.type === 'apiKey' && scheme.in === 'cookie',
    );

  if (!hasCookieAuth) {
    throw new Error(
      'The generated OpenAPI document is missing cookie-based session authentication.',
    );
  }
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
