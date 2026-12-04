import type { NewUser, User } from './user.entity';

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  /** Expects an already normalised email. */
  findByEmail(email: string): Promise<User | null>;
  /**
   * Must reject with `EmailAlreadyExistsError` when the email is taken. Uniqueness is enforced
   * atomically by the store (unique index), never by a prior existence check.
   */
  create(user: NewUser): Promise<User>;
}
