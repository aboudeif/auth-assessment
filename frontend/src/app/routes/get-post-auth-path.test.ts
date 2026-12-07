import { describe, expect, it } from 'vitest';

import { getPostAuthPath } from './get-post-auth-path';

describe('getPostAuthPath', () => {
  it('preserves a safe in-app destination', () => {
    expect(
      getPostAuthPath({
        from: { pathname: '/welcome', search: '?tab=profile', hash: '#details' },
      }),
    ).toBe('/welcome?tab=profile#details');
  });

  it.each([
    { from: { pathname: '/signin' } },
    { from: { pathname: '/signup' } },
    { from: { pathname: '/' } },
    { from: { pathname: '/settings' } },
    { from: { pathname: '//welcome' } },
    { from: { pathname: '/\\welcome' } },
    { from: { pathname: 'https://example.com' } },
    { from: { pathname: '//example.com' } },
    { from: { pathname: '/\\example.com' } },
    { from: { pathname: 42 } },
    null,
  ])('falls back to the welcome route for a disallowed or malformed destination', (state) => {
    expect(getPostAuthPath(state)).toBe('/welcome');
  });
});
