import { normalizeEmail } from '../../../users/domain/credentials-policy';
import type { UserRepository } from '../../../users/domain/user.repository';
import { type AuthenticatedUser, toAuthenticatedUser } from '../authenticated-user';
import { InvalidCredentialsError } from '../errors';
import type { PasswordHasher } from '../ports/password-hasher.port';
import type { IssuedSession, SessionIssuer } from '../session-issuer';

export interface SignInInput {
  readonly email: string;
  readonly password: string;
  readonly rememberMe: boolean;
}

export interface SignInOutput {
  readonly user: AuthenticatedUser;
  readonly session: IssuedSession;
}

export class SignInUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly sessionIssuer: SessionIssuer,
  ) {}

  async execute(input: SignInInput): Promise<SignInOutput> {
    const user = await this.users.findByEmail(normalizeEmail(input.email));
    const passwordMatches = await this.hasher.verify(user?.passwordHash ?? null, input.password);
    if (!user || !passwordMatches) throw new InvalidCredentialsError();

    const session = await this.sessionIssuer.issue(user.id, input.rememberMe);
    return { user: toAuthenticatedUser(user), session };
  }
}
