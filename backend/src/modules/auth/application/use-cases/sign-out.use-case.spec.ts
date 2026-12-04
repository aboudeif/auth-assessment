import { createAuthTestContext, VALID_SIGN_UP } from '../../../../../test/fakes/auth-test-context';
import { UnauthenticatedError } from '../errors';

describe('SignOutUseCase', () => {
  it('revokes the session so the old token stops working', async () => {
    const ctx = createAuthTestContext();
    const { session } = await ctx.signUp.execute(VALID_SIGN_UP);

    await ctx.signOut.execute(session.token);

    await expect(ctx.authenticate.execute(session.token)).rejects.toBeInstanceOf(
      UnauthenticatedError,
    );
    expect(ctx.sessions.count).toBe(0);
  });

  it('is idempotent', async () => {
    const ctx = createAuthTestContext();

    await expect(ctx.signOut.execute('never-issued')).resolves.toBeUndefined();
  });
});
