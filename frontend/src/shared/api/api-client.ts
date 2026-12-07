import { appConfig } from '../config/app-config';

export const API_HTTP_STATUS = Object.freeze({
  NO_CONTENT: 204,
  UNAUTHORIZED: 401,
  SERVER_ERROR: 500,
});

export const API_ERROR_CODES = [
  'VALIDATION_FAILED',
  'EMAIL_ALREADY_EXISTS',
  'INVALID_CREDENTIALS',
  'UNAUTHENTICATED',
  'FORBIDDEN_ORIGIN',
  'RATE_LIMITED',
  'NOT_FOUND',
  'PAYLOAD_TOO_LARGE',
  'BAD_REQUEST',
  'INTERNAL_ERROR',
  'NETWORK_ERROR',
  'REQUEST_TIMEOUT',
  'INVALID_RESPONSE',
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];
export type ApiFieldErrors = Readonly<Record<string, readonly string[]>>;

export interface ApiErrorPayload {
  readonly statusCode: number;
  readonly code: ApiErrorCode;
  readonly message: string;
  readonly details?: ApiFieldErrors;
}

export class ApiClientError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    readonly statusCode?: number,
    readonly details?: ApiFieldErrors,
  ) {
    super(code);
    this.name = 'ApiClientError';
  }
}

export interface ApiRequestOptions {
  readonly method?: 'GET' | 'POST';
  readonly body?: unknown;
  readonly signal?: AbortSignal;
}

export async function apiRequest<TResponse>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<TResponse> {
  assertApiPath(path);

  const method = options.method ?? 'GET';
  if (method === 'GET' && options.body !== undefined) {
    throw new TypeError('GET requests cannot include a request body.');
  }

  const headers = new Headers({ Accept: 'application/json' });
  let body: string | undefined;

  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.body);
  }

  const controller = new AbortController();
  let requestTimedOut = false;
  const timeoutHandle = setTimeout(() => {
    requestTimedOut = true;
    controller.abort();
  }, appConfig.apiTimeoutMs);
  const forwardAbort = (): void => controller.abort();

  if (options.signal?.aborted) {
    clearTimeout(timeoutHandle);
    throw options.signal.reason ?? new DOMException('The request was aborted.', 'AbortError');
  }

  options.signal?.addEventListener('abort', forwardAbort, { once: true });

  try {
    const response = await fetch(`${appConfig.apiBaseUrl}${path}`, {
      method,
      headers,
      body,
      credentials: 'include',
      cache: 'no-store',
      signal: controller.signal,
    });

    if (response.status === API_HTTP_STATUS.NO_CONTENT) return undefined as TResponse;

    const payload = await readResponseBody(response);
    if (!response.ok) throw toApiClientError(payload, response.status);

    if (payload === undefined) {
      throw new ApiClientError('INVALID_RESPONSE', response.status);
    }

    return payload as TResponse;
  } catch (error) {
    if (error instanceof ApiClientError) throw error;
    if (options.signal?.aborted) throw error;
    if (requestTimedOut) throw new ApiClientError('REQUEST_TIMEOUT');
    throw new ApiClientError('NETWORK_ERROR');
  } finally {
    clearTimeout(timeoutHandle);
    options.signal?.removeEventListener('abort', forwardAbort);
  }
}

function assertApiPath(path: string): void {
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) {
    throw new TypeError('API paths must be relative to the configured same-origin API base URL.');
  }
}

async function readResponseBody(response: Response): Promise<unknown> {
  const responseText = await response.text();
  if (responseText.length === 0) return undefined;

  try {
    return JSON.parse(responseText) as unknown;
  } catch {
    throw new ApiClientError('INVALID_RESPONSE', response.status);
  }
}

function toApiClientError(payload: unknown, responseStatus: number): ApiClientError {
  if (!isRecord(payload) || typeof payload.code !== 'string') {
    return new ApiClientError('INVALID_RESPONSE', responseStatus);
  }

  const code = isApiErrorCode(payload.code) ? payload.code : 'INTERNAL_ERROR';
  const details = isApiFieldErrors(payload.details) ? payload.details : undefined;
  return new ApiClientError(code, responseStatus, details);
}

function isApiErrorCode(value: string): value is ApiErrorCode {
  return API_ERROR_CODES.some((code) => code === value);
}

function isApiFieldErrors(value: unknown): value is ApiFieldErrors {
  if (!isRecord(value)) return false;
  return Object.values(value).every(
    (codes) => Array.isArray(codes) && codes.every((code) => typeof code === 'string'),
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
