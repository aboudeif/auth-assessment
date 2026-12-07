import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { ApiClientError } from '../../../shared/api/api-client';
import { getApiErrorTranslationKey } from '../../../shared/api/api-error-message';

const AUTH_FIELD_NAMES = new Set(['email', 'name', 'password']);

export function applyAuthFormError<TForm extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TForm>,
): string | undefined {
  if (!(error instanceof ApiClientError)) return 'errors.generic';

  let hasFieldError = false;
  for (const [field, codes] of Object.entries(error.details ?? {})) {
    if (!AUTH_FIELD_NAMES.has(field)) continue;

    const validCodes = [...new Set(codes.filter((code) => code.length > 0))];
    const firstCode = validCodes[0];
    if (!firstCode) continue;

    setError(field as Path<TForm>, {
      type: 'server',
      message: firstCode,
      types: { server: validCodes },
    });
    hasFieldError = true;
  }

  if (error.code === 'EMAIL_ALREADY_EXISTS') {
    setError('email' as Path<TForm>, { type: 'server', message: 'errors.EMAIL_ALREADY_EXISTS' });
    hasFieldError = true;
  }

  return hasFieldError ? undefined : getApiErrorTranslationKey(error);
}
