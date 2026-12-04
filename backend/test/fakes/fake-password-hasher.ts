import type { PasswordHasher } from '../../src/modules/auth/application/ports/password-hasher.port';

export class FakePasswordHasher implements PasswordHasher {
  readonly verifiedHashes: (string | null)[] = [];

  hash(plainPassword: string): Promise<string> {
    return Promise.resolve(`hashed:${plainPassword}`);
  }

  verify(passwordHash: string | null, plainPassword: string): Promise<boolean> {
    this.verifiedHashes.push(passwordHash);
    return Promise.resolve(passwordHash !== null && passwordHash === `hashed:${plainPassword}`);
  }
}
