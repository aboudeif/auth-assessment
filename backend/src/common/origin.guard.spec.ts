import type { ExecutionContext } from '@nestjs/common';

import { loadAppConfig } from '../config/app-config';
import { ForbiddenOriginError } from './forbidden-origin.error';
import { OriginGuard } from './origin.guard';

const ALLOWED_ORIGIN = 'http://localhost:5173';

const guard = new OriginGuard(
  loadAppConfig({ MONGODB_URI: 'mongodb://localhost:27017/test', CORS_ORIGINS: ALLOWED_ORIGIN }),
);

function contextFor(method: string, origin?: string): ExecutionContext {
  const request = { method, headers: origin === undefined ? {} : { origin } };
  return { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
}

describe('OriginGuard', () => {
  it('allows state-changing requests from an allowed origin', () => {
    expect(guard.canActivate(contextFor('POST', ALLOWED_ORIGIN))).toBe(true);
  });

  it.each([
    ['an unknown origin', 'https://evil.example'],
    ['a look-alike origin', 'http://localhost:5173.evil.example'],
    ['a missing origin', undefined],
  ])('rejects state-changing requests with %s', (_label, origin) => {
    expect(() => guard.canActivate(contextFor('POST', origin))).toThrow(ForbiddenOriginError);
  });

  it.each(['GET', 'HEAD', 'OPTIONS'])('does not require an origin for %s', (method) => {
    expect(guard.canActivate(contextFor(method))).toBe(true);
  });
});
