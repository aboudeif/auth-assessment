import { createAuthTestContext, VALID_SIGN_UP } from '../../../../../test/fakes/auth-test-context';
import { MINUTE_MS } from '../../../../../test/fakes/test-session-policy';
import { UnauthenticatedError } from '../errors';

async function signedUp() {
  const ctx = createAuthTestContext();
  const { session } = await ctx.signUp.execute(VALID_SIGN_UP);
  return { ctx, token: session.token, tokenHash: ctx.tokens.hashToken(session.token) };
}

describe('AuthenticateSessionUseCase', () => {
  it('returns the user for a valid session without security fields', async () => {
    const { ctx, token } = await signedUp();

    const user = await ctx.authenticate.execute(token);

    expect(user.email).toBe('user@example.com');
    expect(user).not.toHaveProperty('passwordHash');
  });

  it('rejects an unknown token', async () => {
    const { ctx } = await signedUp();

    await expect(ctx.authenticate.execute('forged')).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
      reason: 'SESSION_NOT_FOUND',
    });
  });

  it('rejects an idle-expired session even though its record still exists', async () => {
    const { ctx, token, tokenHash } = await signedUp();

    ctx.clock.advance(31 * MINUTE_MS);

    expect(ctx.sessions.peek(tokenHash)).toBeDefined();
    await expect(ctx.authenticate.execute(token)).rejects.toMatchObject({
      reason: 'SESSION_IDLE_EXPIRED',
    });
    expect(ctx.sessions.peek(tokenHash)).toBeUndefined();
  });

  it('enforces the absolute timeout despite continuous activity', async () => {
    const { ctx, token } = await signedUp();

    for (let minutes = 20; minutes < 8 * 60; minutes += 20) {
      ctx.clock.advance(20 * MINUTE_MS);
      await ctx.authenticate.execute(token);
    }
    ctx.clock.advance(20 * MINUTE_MS);

    await expect(ctx.authenticate.execute(token)).rejects.toMatchObject({
      reason: 'SESSION_ABSOLUTE_EXPIRED',
    });
  });

  it('extends the idle window on activity, but only after the touch interval', async () => {
    const { ctx, token, tokenHash } = await signedUp();
    const createdAt = ctx.sessions.peek(tokenHash)?.lastActivityAt;

    ctx.clock.advance(MINUTE_MS / 2);
    await ctx.authenticate.execute(token);
    expect(ctx.sessions.peek(tokenHash)?.lastActivityAt).toEqual(createdAt);

    ctx.clock.advance(MINUTE_MS);
    await ctx.authenticate.execute(token);
    expect(ctx.sessions.peek(tokenHash)?.lastActivityAt).toEqual(ctx.clock.now());
  });

  it('never slides the expiry beyond the absolute limit', async () => {
    const { ctx, token, tokenHash } = await signedUp();
    const absolute = ctx.sessions.peek(tokenHash)?.absoluteExpiresAt;

    for (let step = 0; step < 23; step += 1) {
      ctx.clock.advance(20 * MINUTE_MS);
      await ctx.authenticate.execute(token);
    }
    ctx.clock.advance(15 * MINUTE_MS);
    await ctx.authenticate.execute(token);

    expect(ctx.sessions.peek(tokenHash)?.expiresAt).toEqual(absolute);
  });

  it('rejects and cleans up a session whose user no longer exists', async () => {
    const { ctx, token, tokenHash } = await signedUp();
    ctx.users.remove('user-1');

    await expect(ctx.authenticate.execute(token)).rejects.toMatchObject({
      reason: 'USER_NOT_FOUND',
    });
    expect(ctx.sessions.peek(tokenHash)).toBeUndefined();
  });

  it('always fails with the same public error type', async () => {
    const { ctx } = await signedUp();

    await expect(ctx.authenticate.execute('x')).rejects.toBeInstanceOf(UnauthenticatedError);
  });
});
