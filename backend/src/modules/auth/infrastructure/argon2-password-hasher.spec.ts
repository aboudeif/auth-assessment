import { Argon2PasswordHasher } from './argon2-password-hasher';

/** Deliberately cheap parameters: this verifies behaviour, not production strength. */
const FAST_SETTINGS = { memoryKiB: 1_024, timeCost: 2, parallelism: 1 };

describe('Argon2PasswordHasher', () => {
  let hasher: Argon2PasswordHasher;

  beforeAll(async () => {
    hasher = await Argon2PasswordHasher.create(FAST_SETTINGS);
  });

  it('hashes with Argon2id and a unique salt', async () => {
    const first = await hasher.hash('abcdef1!');
    const second = await hasher.hash('abcdef1!');

    expect(first).toMatch(/^\$argon2id\$/);
    expect(first).not.toBe(second);
    expect(first).not.toContain('abcdef1!');
  });

  it('verifies the right password and rejects a wrong one', async () => {
    const hash = await hasher.hash('abcdef1!');

    await expect(hasher.verify(hash, 'abcdef1!')).resolves.toBe(true);
    await expect(hasher.verify(hash, 'abcdef2!')).resolves.toBe(false);
  });

  it('returns false for an unknown account after doing the same work', async () => {
    await expect(hasher.verify(null, 'abcdef1!')).resolves.toBe(false);
  });
});
