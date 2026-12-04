import { randomBytes } from 'node:crypto';

import * as argon2 from 'argon2';

import type { PasswordHasher } from '../application/ports/password-hasher.port';

export interface Argon2Settings {
  readonly memoryKiB: number;
  readonly timeCost: number;
  readonly parallelism: number;
}

const DUMMY_PASSWORD_BYTES = 16;

export class Argon2PasswordHasher implements PasswordHasher {
  private constructor(
    private readonly options: argon2.Options,
    private readonly dummyHash: string,
  ) {}

  /**
   * The dummy hash is generated at startup with the same parameters as real hashes, from random
   * input (no hard-coded secret), so verifying an unknown account costs the same as a real one.
   */
  static async create(settings: Argon2Settings): Promise<Argon2PasswordHasher> {
    const options: argon2.Options = {
      type: argon2.argon2id,
      memoryCost: settings.memoryKiB,
      timeCost: settings.timeCost,
      parallelism: settings.parallelism,
    };
    const dummyHash = await argon2.hash(randomBytes(DUMMY_PASSWORD_BYTES).toString('hex'), options);
    return new Argon2PasswordHasher(options, dummyHash);
  }

  hash(plainPassword: string): Promise<string> {
    return argon2.hash(plainPassword, this.options);
  }

  async verify(passwordHash: string | null, plainPassword: string): Promise<boolean> {
    if (passwordHash === null) {
      await argon2.verify(this.dummyHash, plainPassword);
      return false;
    }
    return argon2.verify(passwordHash, plainPassword);
  }
}
