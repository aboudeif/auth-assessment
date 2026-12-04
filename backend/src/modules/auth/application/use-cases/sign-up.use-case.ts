import {
  normalizeEmail,
  normalizeName,
  validateSignUpInput,
} from '../../../users/domain/credentials-policy';
import { PolicyViolationError } from '../../../users/domain/errors';
import type { UserRepository } from '../../../users/domain/user.repository';
import { type AuthenticatedUser, toAuthenticatedUser } from '../authenticated-user';
import type { PasswordHasher } from '../ports/password-hasher.port';
import type { IssuedSession, SessionIssuer } from '../session-issuer';

export interface SignUpInput {
  readonly email: string;
  readonly name: string;
  readonly password: string;
}

export interface SignUpOutput {
  readonly user: AuthenticatedUser;
  readonly session: IssuedSession;
}

export class SignUpUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly sessionIssuer: SessionIssuer,
  ) {}

  async execute(input: SignUpInput): Promise<SignUpOutput> {
    const violations = validateSignUpInput(input);
    if (Object.keys(violations).length > 0) throw new PolicyViolationError(violations);

    const passwordHash = await this.hasher.hash(input.password);
    const user = await this.users.create({
      email: normalizeEmail(input.email),
      name: normalizeName(input.name),
      passwordHash,
    });
    const session = await this.sessionIssuer.issue(user.id, false);
    return { user: toAuthenticatedUser(user), session };
  }
}
