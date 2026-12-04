import type { Request, Response } from 'express';

import type { IssuedSession } from '../application/session-issuer';
import { SessionCookieService } from './session-cookie.service';

const ABSOLUTE_EXPIRY = new Date('2026-01-31T00:00:00.000Z');

function buildSession(rememberMe: boolean): IssuedSession {
  return {
    token: 'raw-token',
    expiresAt: ABSOLUTE_EXPIRY,
    absoluteExpiresAt: ABSOLUTE_EXPIRY,
    rememberMe,
  };
}

function fakeResponse() {
  const cookie = jest.fn();
  const clearCookie = jest.fn();
  return { cookie, clearCookie, response: { cookie, clearCookie } as unknown as Response };
}

function requestWith(cookies: Record<string, unknown> | undefined): Request {
  return { cookies } as unknown as Request;
}

describe('SessionCookieService', () => {
  const service = new SessionCookieService({ name: '__Host-sid', secure: true });

  it('sets a hardened browser-session cookie for a normal session', () => {
    const { cookie, response } = fakeResponse();

    service.set(response, buildSession(false));

    expect(cookie).toHaveBeenCalledWith('__Host-sid', 'raw-token', {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/',
    });
  });

  it('persists the cookie until the absolute limit for a remembered session', () => {
    const { cookie, response } = fakeResponse();

    service.set(response, buildSession(true));

    expect(cookie).toHaveBeenCalledWith(
      '__Host-sid',
      'raw-token',
      expect.objectContaining({ httpOnly: true, expires: ABSOLUTE_EXPIRY }),
    );
  });

  it('clears the cookie with the same name, path and flags', () => {
    const { clearCookie, response } = fakeResponse();

    service.clear(response);

    expect(clearCookie).toHaveBeenCalledWith('__Host-sid', {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/',
    });
  });

  it('reads only a non-empty string cookie', () => {
    expect(service.read(requestWith({ '__Host-sid': 'abc' }))).toBe('abc');
    expect(service.read(requestWith({ '__Host-sid': '' }))).toBeUndefined();
    expect(service.read(requestWith({ '__Host-sid': { $ne: null } }))).toBeUndefined();
    expect(service.read(requestWith({}))).toBeUndefined();
    expect(service.read(requestWith(undefined))).toBeUndefined();
  });
});
