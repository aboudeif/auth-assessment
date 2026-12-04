/**
 * Parses CORS_ORIGINS into an exact-match allowlist. Credentials are enabled, so a wildcard or a
 * sloppy value (path, trailing slash) must fail at startup instead of weakening CORS silently.
 */
export function parseCorsOrigins(raw: string): string[] {
  const origins = raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  if (origins.length === 0) throw new Error('CORS_ORIGINS must list at least one origin');
  origins.forEach(assertValidOrigin);
  return origins;
}

function assertValidOrigin(origin: string): void {
  if (origin === '*') throw new Error('CORS_ORIGINS must not contain a wildcard');
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    throw new Error(`CORS_ORIGINS contains an invalid URL: ${origin}`);
  }
  if (parsed.origin !== origin) {
    throw new Error(
      `CORS_ORIGINS entries must be bare origins (no path or trailing slash): ${origin}`,
    );
  }
}
