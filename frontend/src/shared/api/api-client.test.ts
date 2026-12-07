import { afterEach, describe, expect, it, vi } from 'vitest';

import { appConfig } from '../config/app-config';
import { ApiClientError, apiRequest } from './api-client';

function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('shared API client', () => {
  it('sends same-origin credentials and JSON request bodies', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ accepted: true }, 200));
    vi.stubGlobal('fetch', fetchMock);

    await apiRequest<{ accepted: boolean }>('/auth/signin', {
      method: 'POST',
      body: { email: 'user@example.com', password: 'abcdef1!', rememberMe: false },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/auth/signin',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
      }),
    );
    const requestHeaders = new Headers(fetchMock.mock.calls[0]?.[1]?.headers);
    expect(requestHeaders.get('Accept')).toBe('application/json');
    expect(requestHeaders.get('Content-Type')).toBe('application/json');
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      email: 'user@example.com',
      password: 'abcdef1!',
      rememberMe: false,
    });
  });

  it('normalizes stable API error codes and field details without using server messages', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse(
        {
          statusCode: 400,
          code: 'VALIDATION_FAILED',
          message: 'Untrusted server-facing prose',
          details: { password: ['PASSWORD_MISSING_NUMBER'] },
        },
        400,
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest('/auth/signup', { method: 'POST', body: {} })).rejects.toMatchObject({
      name: 'ApiClientError',
      code: 'VALIDATION_FAILED',
      statusCode: 400,
      details: { password: ['PASSWORD_MISSING_NUMBER'] },
      message: 'VALIDATION_FAILED',
    });
  });

  it('accepts the idempotent 204 sign-out response', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      apiRequest<undefined>('/auth/signout', { method: 'POST' }),
    ).resolves.toBeUndefined();
  });

  it('rejects absolute and protocol-relative API paths', async () => {
    await expect(apiRequest('https://example.com/auth/me')).rejects.toBeInstanceOf(TypeError);
    await expect(apiRequest('//example.com/auth/me')).rejects.toBeInstanceOf(TypeError);
  });

  it('aborts a request and exposes the stable timeout code when the deadline is reached', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const timeoutAssertion = expect(apiRequest('/auth/me')).rejects.toMatchObject({
      code: 'REQUEST_TIMEOUT',
    });
    await vi.advanceTimersByTimeAsync(appConfig.apiTimeoutMs);
    await timeoutAssertion;
  });

  it('maps network failures to a stable client error', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest('/auth/me')).rejects.toBeInstanceOf(ApiClientError);
    await expect(apiRequest('/auth/me')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
