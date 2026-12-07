import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { getApiErrorTranslationKey } from '../../../shared/api/api-error-message';
import { FormError } from '../../../shared/components/form-error';
import { useSignOut } from '../hooks/use-auth-actions';
import { useAuthState } from '../model/auth-query';

export function WelcomePage() {
  const auth = useAuthState();
  const signOut = useSignOut();
  const navigate = useNavigate();
  const { t } = useTranslation();

  if (auth.status !== 'authenticated') return null;

  async function handleSignOut(): Promise<void> {
    try {
      await signOut.mutateAsync();
      navigate('/signin', { replace: true });
    } catch {
      // Keep the authenticated query state when the server did not confirm revocation.
    }
  }

  return (
    <main className="mx-auto flex min-h-[65vh] w-full max-w-4xl items-center justify-center px-4 py-12 sm:px-6">
      <section className="w-full max-w-2xl rounded-[2rem] border border-stone-200 bg-white p-8 shadow-[0_24px_80px_-48px_rgba(28,25,23,0.38)] sm:p-12">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-700">
          {t('application.eyebrow')}
        </p>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
          {t('application.welcome')}
        </h1>
        <p className="mt-4 text-base leading-7 text-stone-600">
          {t('application.signedInAs', { name: auth.user.name })}
        </p>
        <div className="mt-9 border-t border-stone-100 pt-6">
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-800 transition hover:border-stone-500 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={signOut.isPending}
            onClick={() => void handleSignOut()}
            type="button"
          >
            {signOut.isPending ? t('common.signingOut') : t('application.signOut')}
          </button>
          {signOut.isError ? (
            <div className="mt-4">
              <FormError translationKey={getApiErrorTranslationKey(signOut.error)} />
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
