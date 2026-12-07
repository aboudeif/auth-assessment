import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation } from 'react-router';

import { useAuthState } from '../../features/authentication/model/auth-query';
import { getApiErrorTranslationKey } from '../../shared/api/api-error-message';

interface RouteGateProps {
  readonly access: 'guest' | 'authenticated' | 'root';
}

/**
 * Route gate driven entirely by the `/auth/me` query (`useAuthState`); no
 * client-side boolean decides access.
 *
 * Props:
 * - `access` (required): `'guest'` renders the route only for unauthenticated
 *   visitors, `'authenticated'` only for signed-in users, and `'root'` redirects
 *   `/` to `/welcome` when signed in and to `/signin` otherwise.
 *
 * States:
 * - While the session is being checked it renders a loading message
 *   (`routes.checkingSession`, `role="status"`).
 * - If the session check fails it renders the error page with a retry button
 *   (`routes.sessionCheckFailed`); retrying re-runs the `/me` query.
 * - A guest visiting a guest-only route while signed in is redirected to
 *   `/welcome`; an unauthenticated visitor on a protected route is redirected
 *   to `/signin` with the attempted location kept in `state.from` so the
 *   sign-in page can send them back afterwards.
 *
 * The three exported wrappers are the only public API; `RouteGate` itself is
 * not rendered directly.
 */
function RouteGate({ access }: RouteGateProps) {
  const auth = useAuthState();
  const location = useLocation();
  const { t } = useTranslation();

  if (auth.status === 'loading') {
    return (
      <main className="flex min-h-[60vh] items-center justify-center px-4">
        <p
          className="rounded-full border border-stone-200 bg-white px-5 py-3 text-sm text-stone-600"
          role="status"
        >
          {t('routes.checkingSession')}
        </p>
      </main>
    );
  }

  if (auth.status === 'error') {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-semibold text-stone-950">{t('routes.sessionCheckFailed')}</h1>
        <p className="text-sm leading-6 text-stone-600" role="alert">
          {t(getApiErrorTranslationKey(auth.error), { defaultValue: t('errors.generic') })}
        </p>
        <button
          className="min-h-11 rounded-xl bg-stone-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
          onClick={() => void auth.retry()}
          type="button"
        >
          {t('common.retry')}
        </button>
      </main>
    );
  }

  if (access === 'root') {
    return <Navigate replace to={auth.status === 'authenticated' ? '/welcome' : '/signin'} />;
  }

  if (access === 'guest' && auth.status === 'authenticated') {
    return <Navigate replace to="/welcome" />;
  }

  if (access === 'authenticated' && auth.status === 'unauthenticated') {
    return <Navigate replace state={{ from: location }} to="/signin" />;
  }

  return <Outlet />;
}

export function GuestOnlyRoute() {
  return <RouteGate access="guest" />;
}

export function ProtectedRoute() {
  return <RouteGate access="authenticated" />;
}

export function RootRedirect() {
  return <RouteGate access="root" />;
}
