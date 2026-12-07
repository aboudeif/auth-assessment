import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4 py-12">
      <section className="w-full rounded-[1.75rem] border border-stone-200 bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">
          {t('routes.notFoundCode')}
        </p>
        <h1 className="mt-3 text-2xl font-semibold text-stone-950">{t('routes.notFoundTitle')}</h1>
        <p className="mt-3 text-sm leading-6 text-stone-600">{t('routes.notFoundDescription')}</p>
        <Link
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-stone-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
          to="/"
        >
          {t('routes.returnHome')}
        </Link>
      </section>
    </main>
  );
}
