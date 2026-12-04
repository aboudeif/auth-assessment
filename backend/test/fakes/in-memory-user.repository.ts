import { EmailAlreadyExistsError } from '../../src/modules/users/domain/errors';
import type { NewUser, User } from '../../src/modules/users/domain/user.entity';
import type { UserRepository } from '../../src/modules/users/domain/user.repository';

/** Mirrors a unique index: check and insert happen in one synchronous step. */
export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();
  private sequence = 0;

  get count(): number {
    return this.users.size;
  }

  findById(id: string): Promise<User | null> {
    return Promise.resolve(this.users.get(id) ?? null);
  }

  findByEmail(email: string): Promise<User | null> {
    const found = [...this.users.values()].find((user) => user.email === email);
    return Promise.resolve(found ?? null);
  }

  create(newUser: NewUser): Promise<User> {
    const emailTaken = [...this.users.values()].some((user) => user.email === newUser.email);
    if (emailTaken) return Promise.reject(new EmailAlreadyExistsError());
    this.sequence += 1;
    const user: User = { ...newUser, id: `user-${this.sequence}`, createdAt: new Date(0) };
    this.users.set(user.id, user);
    return Promise.resolve(user);
  }

  remove(id: string): void {
    this.users.delete(id);
  }
}
