import type { User } from '../../users/domain/user.entity';

/** What the outside world may know about a user. No security fields. */
export interface AuthenticatedUser {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly createdAt: Date;
}

export function toAuthenticatedUser(user: User): AuthenticatedUser {
  return { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt };
}
