const DEFAULT_API_BASE_URL = '/api/v1';
const DEFAULT_API_TIMEOUT_MS = 10_000;
const API_BASE_PATH_PATTERN = /^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/;
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/;

function readApiBaseUrl(): string {
  const configuredValue = import.meta.env.VITE_API_BASE_URL?.trim();
  const value = configuredValue || DEFAULT_API_BASE_URL;

  if (!API_BASE_PATH_PATTERN.test(value) || value.endsWith('/')) {
    throw new Error(
      'VITE_API_BASE_URL must be a same-origin absolute path without a trailing slash.',
    );
  }

  return value;
}

function readApiTimeoutMs(): number {
  const configuredValue = import.meta.env.VITE_API_TIMEOUT_MS?.trim();
  if (!configuredValue) return DEFAULT_API_TIMEOUT_MS;

  if (!POSITIVE_INTEGER_PATTERN.test(configuredValue)) {
    throw new Error('VITE_API_TIMEOUT_MS must be a positive integer.');
  }

  const timeoutMs = Number(configuredValue);
  if (!Number.isSafeInteger(timeoutMs)) {
    throw new Error('VITE_API_TIMEOUT_MS must be a safe integer.');
  }

  return timeoutMs;
}

/** Public browser configuration only. Never place credentials or secrets in VITE_* variables. */
export const appConfig = Object.freeze({
  apiBaseUrl: readApiBaseUrl(),
  apiTimeoutMs: readApiTimeoutMs(),
});
