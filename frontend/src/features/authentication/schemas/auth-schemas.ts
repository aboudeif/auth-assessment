import { z } from 'zod';

export const AUTH_POLICY_LIMITS = Object.freeze({
  passwordMinLength: 8,
  passwordMaxLength: 128,
  nameMinLength: 3,
  nameMaxLength: 100,
  emailMaxLength: 254,
});

const LETTER_PATTERN = /\p{L}/u;
const DIGIT_PATTERN = /\p{Nd}/u;
const SPECIAL_CHARACTER_PATTERN = /[^\p{L}\p{Nd}\s]/u;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type PasswordViolationCode =
  | 'PASSWORD_TOO_SHORT'
  | 'PASSWORD_TOO_LONG'
  | 'PASSWORD_MISSING_LETTER'
  | 'PASSWORD_MISSING_NUMBER'
  | 'PASSWORD_MISSING_SPECIAL';
export type NameViolationCode = 'NAME_TOO_SHORT' | 'NAME_TOO_LONG';
export type EmailViolationCode = 'EMAIL_INVALID';

export interface SignUpFormValues {
  readonly email: string;
  readonly name: string;
  readonly password: string;
}

export interface SignInFormValues {
  readonly email: string;
  readonly password: string;
  readonly rememberMe: boolean;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeName(name: string): string {
  return name.trim();
}

export function getEmailViolationCodes(email: string): EmailViolationCode[] {
  const normalized = normalizeEmail(email);
  return EMAIL_PATTERN.test(normalized) && normalized.length <= AUTH_POLICY_LIMITS.emailMaxLength
    ? []
    : ['EMAIL_INVALID'];
}

export function getNameViolationCodes(name: string): NameViolationCode[] {
  const normalizedLength = normalizeName(name).length;
  if (normalizedLength < AUTH_POLICY_LIMITS.nameMinLength) return ['NAME_TOO_SHORT'];
  if (normalizedLength > AUTH_POLICY_LIMITS.nameMaxLength) return ['NAME_TOO_LONG'];
  return [];
}

export function getPasswordViolationCodes(password: string): PasswordViolationCode[] {
  const violations: PasswordViolationCode[] = [];
  if (password.length < AUTH_POLICY_LIMITS.passwordMinLength) violations.push('PASSWORD_TOO_SHORT');
  if (password.length > AUTH_POLICY_LIMITS.passwordMaxLength) violations.push('PASSWORD_TOO_LONG');
  if (!LETTER_PATTERN.test(password)) violations.push('PASSWORD_MISSING_LETTER');
  if (!DIGIT_PATTERN.test(password)) violations.push('PASSWORD_MISSING_NUMBER');
  if (!SPECIAL_CHARACTER_PATTERN.test(password)) violations.push('PASSWORD_MISSING_SPECIAL');
  return violations;
}

const emailSchema = z.string().superRefine((value, context) => {
  for (const code of getEmailViolationCodes(value)) {
    context.addIssue({ code: 'custom', message: code });
  }
});

const nameSchema = z.string().superRefine((value, context) => {
  for (const code of getNameViolationCodes(value)) {
    context.addIssue({ code: 'custom', message: code });
  }
});

const passwordSchema = z.string().superRefine((value, context) => {
  for (const code of getPasswordViolationCodes(value)) {
    context.addIssue({ code: 'custom', message: code });
  }
});

export const signUpSchema = z.object({
  email: emailSchema,
  name: nameSchema,
  password: passwordSchema,
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'PASSWORD_REQUIRED'),
  rememberMe: z.boolean(),
});

export function toSignUpPayload(values: SignUpFormValues) {
  return {
    email: normalizeEmail(values.email),
    name: normalizeName(values.name),
    password: values.password,
  };
}

export function toSignInPayload(values: SignInFormValues) {
  return {
    email: normalizeEmail(values.email),
    password: values.password,
    rememberMe: values.rememberMe,
  };
}
