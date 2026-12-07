import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Link, Outlet, Route, Routes } from 'react-router';

import { SignInPage } from '../features/authentication/pages/sign-in-page';
import { SignUpPage } from '../features/authentication/pages/sign-up-page';
import { WelcomePage } from '../features/authentication/pages/welcome-page';
import { getLocaleDirection } from '../shared/i18n';
import { GuestOnlyRoute, ProtectedRoute, RootRedirect } from './routes/auth-route-guards';
import { NotFoundPage } from './routes/not-found-page';

function ApplicationLayout() {
  const { i18n, t } = useTranslation();

  useEffect(() => {
    const language = i18n.resolvedLanguage ?? 'en';
    document.documentElement.lang = language;
    document.documentElement.dir = getLocaleDirection(language);
    document.title = t('app.documentTitle');
  }, [i18n, i18n.resolvedLanguage, t]);

  return (
    <div className="min-h-screen bg-[#f7f7f4] text-stone-950">
      <header className="mx-auto flex w-full max-w-7xl items-center gap-4 px-4 py-5 sm:px-6 lg:px-10">
        <Link aria-label={t('app.brand')} className="inline-flex items-center gap-3" to="/">
          <span
            aria-hidden="true"
            className="inline-flex size-10 items-center justify-center rounded-xl bg-stone-950 text-sm font-black text-amber-300"
          >
            A
          </span>
          <span className="text-sm font-bold tracking-tight text-stone-900">{t('app.brand')}</span>
        </Link>
      </header>
      <Outlet />
      <footer className="mx-auto max-w-7xl px-4 pb-6 text-center text-xs text-stone-600 sm:px-6 lg:px-10">
        {t('app.footer')}
      </footer>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<ApplicationLayout />}>
          <Route element={<RootRedirect />} path="/" />
          <Route element={<GuestOnlyRoute />}>
            <Route element={<SignInPage />} path="/signin" />
            <Route element={<SignUpPage />} path="/signup" />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route element={<WelcomePage />} path="/welcome" />
          </Route>
          <Route element={<NotFoundPage />} path="*" />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
