export interface PasswordHasher {
  hash(plainPassword: string): Promise<string>;
  /**
   * Passing `null` (unknown account) must still perform a full verification against a dummy
   * hash and return `false`, so response timing does not reveal whether the account exists.
   */
  verify(passwordHash: string | null, plainPassword: string): Promise<boolean>;
}
