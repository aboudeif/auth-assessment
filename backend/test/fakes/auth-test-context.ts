import { SessionIssuer } from '../../src/modules/auth/application/session-issuer';
import { AuthenticateSessionUseCase } from '../../src/modules/auth/application/use-cases/authenticate-session.use-case';
import { SignInUseCase } from '../../src/modules/auth/application/use-cases/sign-in.use-case';
import { SignOutUseCase } from '../../src/modules/auth/application/use-cases/sign-out.use-case';
import { SignUpUseCase } from '../../src/modules/auth/application/use-cases/sign-up.use-case';
import { FakeClock } from './fake-clock';
import { FakePasswordHasher } from './fake-password-hasher';
import { FakeSessionTokenGenerator } from './fake-session-token-generator';
import { InMemorySessionRepository } from './in-memory-session.repository';
import { InMemoryUserRepository } from './in-memory-user.repository';
import { TEST_SESSION_POLICY } from './test-session-policy';

export const VALID_SIGN_UP = {
  email: 'user@example.com',
  name: 'Abdallah',
  password: 'abcdef1!',
} as const;

/** Wires every use case to in-memory fakes. No framework, no database. */
export function createAuthTestContext() {
  const users = new InMemoryUserRepository();
  const sessions = new InMemorySessionRepository();
  const hasher = new FakePasswordHasher();
  const tokens = new FakeSessionTokenGenerator();
  const clock = new FakeClock();
  const issuer = new SessionIssuer(sessions, tokens, clock, TEST_SESSION_POLICY);

  return {
    users,
    sessions,
    hasher,
    tokens,
    clock,
    signUp: new SignUpUseCase(users, hasher, issuer),
    signIn: new SignInUseCase(users, hasher, issuer),
    signOut: new SignOutUseCase(sessions, tokens),
    authenticate: new AuthenticateSessionUseCase(
      users,
      sessions,
      tokens,
      clock,
      TEST_SESSION_POLICY,
    ),
  };
}
