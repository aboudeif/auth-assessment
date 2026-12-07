import { describe, expect, it } from 'vitest';

import policyFixtures from '../../../../../test-fixtures/password-policy-cases.json';
import {
  AUTH_POLICY_LIMITS,
  getEmailViolationCodes,
  getNameViolationCodes,
  getPasswordViolationCodes,
  normalizeEmail,
  normalizeName,
  signInSchema,
  signUpSchema,
  toSignUpPayload,
} from './auth-schemas';

interface PolicyFixture<TValue = string> {
  readonly description: string;
  readonly value: TValue;
  readonly valid: boolean;
  readonly codes: readonly string[];
}

interface PasswordPolicyFixtures {
  readonly password: readonly PolicyFixture[];
  readonly name: readonly PolicyFixture[];
  readonly email: readonly PolicyFixture[];
}

const fixtures = policyFixtures as PasswordPolicyFixtures;

describe('frontend credential policies', () => {
  it('matches every shared password fixture', () => {
    for (const fixture of fixtures.password) {
      expect(getPasswordViolationCodes(fixture.value), fixture.description).toEqual(fixture.codes);
      expect(fixture.valid, fixture.description).toBe(fixture.codes.length === 0);
    }
  });

  it('matches every shared name fixture', () => {
    for (const fixture of fixtures.name) {
      expect(getNameViolationCodes(fixture.value), fixture.description).toEqual(fixture.codes);
      expect(fixture.valid, fixture.description).toBe(fixture.codes.length === 0);
    }
  });

  it('matches every shared email fixture', () => {
    for (const fixture of fixtures.email) {
      expect(getEmailViolationCodes(fixture.value), fixture.description).toEqual(fixture.codes);
      expect(fixture.valid, fixture.description).toBe(fixture.codes.length === 0);
    }
  });

  it('normalizes email and name before sending signup data', () => {
    expect(normalizeEmail('  User@Example.COM  ')).toBe('user@example.com');
    expect(normalizeName('  Amira Hassan  ')).toBe('Amira Hassan');
    expect(
      toSignUpPayload({ email: ' User@Example.COM ', name: ' Amira ', password: 'abcdef1!' }),
    ).toEqual({ email: 'user@example.com', name: 'Amira', password: 'abcdef1!' });
  });

  it('accepts the exact maximum password length and rejects a longer password', () => {
    const atMaximumLength = `${'a'.repeat(126)}1!`;
    const overMaximumLength = `${'a'.repeat(127)}1!`;

    expect(atMaximumLength).toHaveLength(AUTH_POLICY_LIMITS.passwordMaxLength);
    expect(
      signUpSchema.safeParse({
        email: 'user@example.com',
        name: 'Amira',
        password: atMaximumLength,
      }).success,
    ).toBe(true);
    expect(
      signUpSchema.safeParse({
        email: 'user@example.com',
        name: 'Amira',
        password: overMaximumLength,
      }).success,
    ).toBe(false);
  });

  it('does not apply new-password complexity rules to an existing sign-in password', () => {
    expect(
      signInSchema.safeParse({
        email: 'user@example.com',
        password: 'legacy-password',
        rememberMe: false,
      }).success,
    ).toBe(true);
  });
});
