import type { InputHTMLAttributes } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { getFieldErrorTranslationKey } from '../api/api-error-message';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'name'> {
  readonly id: string;
  readonly label: string;
  readonly errorCodes?: readonly string[];
  readonly errorValues?: Readonly<Record<string, string | number>>;
  readonly describedBy?: string;
  readonly registration: UseFormRegisterReturn;
}

export function TextField({
  id,
  label,
  errorCodes = [],
  errorValues = {},
  describedBy,
  registration,
  ...inputProps
}: TextFieldProps) {
  const { t } = useTranslation();
  const errorId = `${id}-error`;
  const hasErrors = errorCodes.length > 0;
  const descriptionIds = [describedBy, hasErrors ? errorId : undefined]
    .filter((value): value is string => Boolean(value))
    .join(' ');
  const fallbackErrorMessage = t('validation.generic');

  return (
    <div className="grid gap-2">
      <label className="text-sm font-semibold text-stone-800" htmlFor={id}>
        {label}
      </label>
      <input
        {...registration}
        {...inputProps}
        aria-describedby={descriptionIds || undefined}
        aria-invalid={hasErrors || undefined}
        className="min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-start text-base text-stone-950 outline-none transition placeholder:text-stone-400 hover:border-stone-400 focus:border-amber-600 focus:ring-4 focus:ring-amber-100 aria-invalid:border-rose-500 aria-invalid:focus:ring-rose-100"
        id={id}
      />
      {hasErrors ? (
        <ul aria-live="polite" className="grid gap-1 text-sm text-rose-700" id={errorId}>
          {errorCodes.map((code) => (
            <li key={code}>
              {t(getFieldErrorTranslationKey(code), {
                ...errorValues,
                defaultValue: fallbackErrorMessage,
              })}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
