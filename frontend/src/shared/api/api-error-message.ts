import { ApiClientError } from './api-client';

export function getApiErrorTranslationKey(error: unknown): string {
  return error instanceof ApiClientError ? `errors.${error.code}` : 'errors.generic';
}

export function getFieldErrorTranslationKey(code: string): string {
  if (code.startsWith('errors.') || code.startsWith('validation.')) return code;
  return `validation.${code}`;
}
