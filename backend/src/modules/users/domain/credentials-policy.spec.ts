import fixtures from '../../../../../test-fixtures/password-policy-cases.json';
import {
  normalizeEmail,
  normalizeName,
  validateEmail,
  validateName,
  validatePassword,
  validateSignUpInput,
} from './credentials-policy';

describe('credentials policy (shared fixtures)', () => {
  it.each(fixtures.password)('password: $description', ({ value, codes, valid }) => {
    const violations = validatePassword(value);
    expect(violations).toEqual(codes);
    expect(violations.length === 0).toBe(valid);
  });

  it.each(fixtures.name)('name: $description', ({ value, codes, valid }) => {
    const violations = validateName(value);
    expect(violations).toEqual(codes);
    expect(violations.length === 0).toBe(valid);
  });

  it.each(fixtures.email)('email: $description', ({ value, codes, valid }) => {
    const violations = validateEmail(value);
    expect(violations).toEqual(codes);
    expect(violations.length === 0).toBe(valid);
  });
});

describe('credentials policy (limits and normalisation)', () => {
  it('rejects passwords longer than the maximum', () => {
    expect(validatePassword(`a1!${'x'.repeat(130)}`)).toEqual(['PASSWORD_TOO_LONG']);
  });

  it('rejects names longer than the maximum', () => {
    expect(validateName('a'.repeat(101))).toEqual(['NAME_TOO_LONG']);
  });

  it('rejects emails longer than the maximum', () => {
    expect(validateEmail(`${'a'.repeat(250)}@example.com`)).toEqual(['EMAIL_INVALID']);
  });

  it('normalises email and name', () => {
    expect(normalizeEmail('  User@Example.COM ')).toBe('user@example.com');
    expect(normalizeName('  Abdallah ')).toBe('Abdallah');
  });

  it('returns only failing fields for a sign-up payload', () => {
    expect(validateSignUpInput({ email: 'x', name: 'Abdallah', password: 'abcdef1!' })).toEqual({
      email: ['EMAIL_INVALID'],
    });
    expect(
      validateSignUpInput({ email: 'a@b.co', name: 'Abdallah', password: 'abcdef1!' }),
    ).toEqual({});
  });
});
