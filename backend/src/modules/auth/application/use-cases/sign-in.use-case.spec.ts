import { createAuthTestContext, VALID_SIGN_UP } from '../../../../../test/fakes/auth-test-context';
import { DAY_MS, HOUR_MS } from '../../../../../test/fakes/test-session-policy';
import { InvalidCredentialsError } from '../errors';

async function contextWithUser() {
  const ctx = createAuthTestContext();
  await ctx.signUp.execute(VALID_SIGN_UP);
  return ctx;
}

describe('SignInUseCase', () => {
  it('signs in with valid credentials and a differently cased email', async () => {
    const ctx = await contextWithUser();

    const { user, session } = await ctx.signIn.execute({
      email: 'USER@Example.com',
      password: VALID_SIGN_UP.password,
      rememberMe: false,
    });

    expect(user.email).toBe('user@example.com');
    expect(user).not.toHaveProperty('passwordHash');
    expect(session.token).toBe('token-2');
  });

  it('issues a new token on every sign-in', async () => {
    const ctx = await contextWithUser();
    const input = {
      email: VALID_SIGN_UP.email,
      password: VALID_SIGN_UP.password,
      rememberMe: false,
    };

    const first = await ctx.signIn.execute(input);
    const second = await ctx.signIn.execute(input);

    expect(first.session.token).not.toBe(second.session.token);
  });

  it('rejects a wrong password with the generic error', async () => {
    const ctx = await contextWithUser();

    const attempt = ctx.signIn.execute({
      email: VALID_SIGN_UP.email,
      password: 'wrong-pass1!',
      rememberMe: false,
    });

    await expect(attempt).rejects.toBeInstanceOf(InvalidCredentialsError);
  });

  it('answers an unknown email exactly like a wrong password, and still verifies a hash', async () => {
    const ctx = await contextWithUser();

    const unknown = ctx.signIn.execute({
      email: 'ghost@example.com',
      password: 'abcdef1!',
      rememberMe: false,
    });

    await expect(unknown).rejects.toBeInstanceOf(InvalidCredentialsError);
    await expect(unknown).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    expect(ctx.hasher.verifiedHashes).toContain(null);
  });

  it('creates a longer-lived session when rememberMe is set', async () => {
    const ctx = await contextWithUser();
    const base = { email: VALID_SIGN_UP.email, password: VALID_SIGN_UP.password };

    const normal = await ctx.signIn.execute({ ...base, rememberMe: false });
    const remembered = await ctx.signIn.execute({ ...base, rememberMe: true });

    expect(normal.session.absoluteExpiresAt.getTime() - ctx.clock.now().getTime()).toBe(
      8 * HOUR_MS,
    );
    expect(remembered.session.absoluteExpiresAt.getTime() - ctx.clock.now().getTime()).toBe(
      30 * DAY_MS,
    );
  });
});
