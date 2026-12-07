import { useTranslation } from 'react-i18next';

interface FormErrorProps {
  readonly translationKey?: string;
}

export function FormError({ translationKey }: FormErrorProps) {
  const { t } = useTranslation();
  if (!translationKey) return null;

  return (
    <div
      aria-live="assertive"
      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
      role="alert"
    >
      {t(translationKey, { defaultValue: t('errors.generic') })}
    </div>
  );
}
