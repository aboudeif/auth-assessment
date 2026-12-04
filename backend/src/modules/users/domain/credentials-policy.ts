import type { FieldViolations } from './errors';

export const PASSWORD_POLICY = { MIN_LENGTH: 8, MAX_LENGTH: 128 } as const;
export const NAME_POLICY = { MIN_LENGTH: 3, MAX_LENGTH: 100 } as const;
export const EMAIL_POLICY = { MAX_LENGTH: 254 } as const;

export type PasswordViolationCode =
  | 'PASSWORD_TOO_SHORT'
  | 'PASSWORD_TOO_LONG'
  | 'PASSWORD_MISSING_LETTER'
  | 'PASSWORD_MISSING_NUMBER'
  | 'PASSWORD_MISSING_SPECIAL';
export type NameViolationCode = 'NAME_TOO_SHORT' | 'NAME_TOO_LONG';
export type EmailViolationCode = 'EMAIL_INVALID';

const LETTER_PATTERN = /\p{L}/u;
const DIGIT_PATTERN = /\p{Nd}/u;
/** Any character that is not a letter, a digit or whitespace. */
const SPECIAL_CHARACTER_PATTERN = /[^\p{L}\p{Nd}\s]/u;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeName(name: string): string {
  return name.trim();
}

export function validateEmail(email: string): EmailViolationCode[] {
  const normalized = normalizeEmail(email);
  const isValid = EMAIL_PATTERN.test(normalized) && normalized.length <= EMAIL_POLICY.MAX_LENGTH;
  return isValid ? [] : ['EMAIL_INVALID'];
}

export function validateName(name: string): NameViolationCode[] {
  const { length } = normalizeName(name);
  if (length < NAME_POLICY.MIN_LENGTH) return ['NAME_TOO_SHORT'];
  if (length > NAME_POLICY.MAX_LENGTH) return ['NAME_TOO_LONG'];
  return [];
}

export function validatePassword(password: string): PasswordViolationCode[] {
  const violations: PasswordViolationCode[] = [];
  if (password.length < PASSWORD_POLICY.MIN_LENGTH) violations.push('PASSWORD_TOO_SHORT');
  if (password.length > PASSWORD_POLICY.MAX_LENGTH) violations.push('PASSWORD_TOO_LONG');
  if (!LETTER_PATTERN.test(password)) violations.push('PASSWORD_MISSING_LETTER');
  if (!DIGIT_PATTERN.test(password)) violations.push('PASSWORD_MISSING_NUMBER');
  if (!SPECIAL_CHARACTER_PATTERN.test(password)) violations.push('PASSWORD_MISSING_SPECIAL');
  return violations;
}

export interface SignUpFields {
  readonly email: string;
  readonly name: string;
  readonly password: string;
}

/** Returns only the failing fields; an empty object means the input is valid. */
export function validateSignUpInput(fields: SignUpFields): FieldViolations {
  const perField: Record<keyof SignUpFields, readonly string[]> = {
    email: validateEmail(fields.email),
    name: validateName(fields.name),
    password: validatePassword(fields.password),
  };
  return Object.fromEntries(Object.entries(perField).filter(([, codes]) => codes.length > 0));
}
