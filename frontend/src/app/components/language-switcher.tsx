import { useTranslation } from 'react-i18next';

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const nextLanguage = i18n.resolvedLanguage?.startsWith('ar') === true ? 'en' : 'ar';

  return (
    <button
      aria-label={t('app.switchLanguage')}
      className="inline-flex min-h-10 items-center justify-center rounded-full border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:border-stone-500 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
      onClick={() => void i18n.changeLanguage(nextLanguage)}
      type="button"
    >
      {t('app.switchLanguage')}
    </button>
  );
}
