import type { FieldError } from 'react-hook-form';

export function getFieldErrorCodes(error: FieldError | undefined): string[] {
  if (!error) return [];

  const typedCodes = Object.values(error.types ?? {}).flatMap((value): string[] => {
    if (Array.isArray(value)) {
      return value.filter(
        (entry): entry is string => typeof entry === 'string' && entry.length > 0,
      );
    }

    return typeof value === 'string' && value.length > 0 ? [value] : [];
  });

  if (typedCodes.length > 0) return [...new Set(typedCodes)];
  return typeof error.message === 'string' && error.message.length > 0 ? [error.message] : [];
}
