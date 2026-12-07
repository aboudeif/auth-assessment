import { useTranslation } from 'react-i18next';

/**
 * Decorative brand panel shown beside the sign-in and sign-up forms.
 *
 * Takes no props and has no variants, states or callbacks. All visible text comes
 * from the `app.eyebrow`, `app.panelTitle`, `app.panelDescription` and
 * `app.securityNote` translation keys. The panel is hidden below the `lg`
 * breakpoint (see `AuthFormLayout`); the decorative circles are `aria-hidden`.
 */
export function AuthBrandPanel() {
  const { t } = useTranslation();

  return (
    <aside className="relative hidden min-h-[38rem] overflow-hidden rounded-[2rem] border border-stone-200 bg-white p-10 text-stone-950 lg:flex lg:flex-col lg:justify-between">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -end-20 -top-24 size-80 rounded-full border border-amber-300/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -end-4 -top-8 size-56 rounded-full border border-amber-300/20"
      />
      <div className="relative">
        <div
          aria-hidden="true"
          className="inline-flex size-12 items-center justify-center rounded-2xl bg-amber-300 text-lg font-black text-stone-950"
        >
          A
        </div>
        <p className="mt-16 text-xs font-semibold uppercase tracking-[0.24em] text-amber-700">
          {t('app.eyebrow')}
        </p>
        <h2 className="mt-5 max-w-sm text-4xl font-semibold leading-tight tracking-tight text-stone-950">
          {t('app.panelTitle')}
        </h2>
        <p className="mt-5 max-w-sm text-base leading-7 text-stone-600">
          {t('app.panelDescription')}
        </p>
      </div>
      <p className="relative text-xs text-stone-500">{t('app.securityNote')}</p>
    </aside>
  );
}
