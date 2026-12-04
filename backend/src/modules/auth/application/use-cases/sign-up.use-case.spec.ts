import { createAuthTestContext, VALID_SIGN_UP } from '../../../../../test/fakes/auth-test-context';
import { EmailAlreadyExistsError, PolicyViolationError } from '../../../users/domain/errors';

describe('SignUpUseCase', () => {
  it('creates the user, normalises input and issues a session', async () => {
    const ctx = createAuthTestContext();

    const { user, session } = await ctx.signUp.execute({
      email: '  User@Example.COM ',
      name: '  Abdallah ',
      password: VALID_SIGN_UP.password,
    });

    expect(user.email).toBe('user@example.com');
    expect(user.name).toBe('Abdallah');
    expect(session.token).toBe('token-1');
    expect(ctx.sessions.count).toBe(1);
  });

  it('never exposes password data in the result', async () => {
    const ctx = createAuthTestContext();

    const result = await ctx.signUp.execute(VALID_SIGN_UP);

    expect(result.user).not.toHaveProperty('passwordHash');
    expect(result.user).not.toHaveProperty('password');
  });

  it('reports every failing field and stores nothing', async () => {
    const ctx = createAuthTestContext();

    const attempt = ctx.signUp.execute({ email: 'nope', name: 'ab', password: 'abc' });

    await expect(attempt).rejects.toBeInstanceOf(PolicyViolationError);
    await expect(attempt).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      details: {
        email: ['EMAIL_INVALID'],
        name: ['NAME_TOO_SHORT'],
        password: ['PASSWORD_TOO_SHORT', 'PASSWORD_MISSING_NUMBER', 'PASSWORD_MISSING_SPECIAL'],
      },
    });
    expect(ctx.users.count).toBe(0);
    expect(ctx.sessions.count).toBe(0);
  });

  it('rejects a duplicate email regardless of case', async () => {
    const ctx = createAuthTestContext();
    await ctx.signUp.execute(VALID_SIGN_UP);

    const attempt = ctx.signUp.execute({ ...VALID_SIGN_UP, email: 'USER@example.com' });

    await expect(attempt).rejects.toBeInstanceOf(EmailAlreadyExistsError);
    expect(ctx.sessions.count).toBe(1);
  });

  it('lets exactly one of several concurrent sign-ups with the same email succeed', async () => {
    const ctx = createAuthTestContext();

    const outcomes = await Promise.allSettled(
      Array.from({ length: 5 }, () => ctx.signUp.execute(VALID_SIGN_UP)),
    );

    expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
    expect(ctx.users.count).toBe(1);
  });
});
