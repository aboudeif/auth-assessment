import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';

import { getPostAuthPath } from '../../../app/routes/get-post-auth-path';
import { FormError } from '../../../shared/components/form-error';
import { SubmitButton } from '../../../shared/components/submit-button';
import { TextField } from '../../../shared/components/text-field';
import { getFieldErrorCodes } from '../../../shared/forms/get-field-error-codes';
import { AuthCard } from '../components/auth-card';
import { applyAuthFormError } from '../components/auth-form-errors';
import { AuthFormLayout } from '../components/auth-form-layout';
import { useSignIn } from '../hooks/use-auth-actions';
import { type SignInFormValues, signInSchema, toSignInPayload } from '../schemas/auth-schemas';

export function SignInPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const signIn = useSignIn();
  const [submitError, setSubmitError] = useState<string>();
  const submissionLock = useRef(false);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
    mode: 'onBlur',
    criteriaMode: 'all',
  });

  const onSubmit = handleSubmit(async (values) => {
    if (submissionLock.current) return;
    submissionLock.current = true;
    setSubmitError(undefined);
    try {
      await signIn.mutateAsync(toSignInPayload(values));
      if (isMounted.current) navigate(getPostAuthPath(location.state), { replace: true });
    } catch (error) {
      if (isMounted.current) setSubmitError(applyAuthFormError(error, setError));
    } finally {
      submissionLock.current = false;
    }
  });

  return (
    <AuthFormLayout>
      <AuthCard
        description={t('auth.signin.description')}
        footer={
          <p>
            {t('auth.signin.noAccount')}{' '}
            <Link
              className="font-semibold text-stone-950 underline decoration-amber-500 underline-offset-4 hover:text-amber-800"
              to="/signup"
            >
              {t('auth.signin.createAccountLink')}
            </Link>
          </p>
        }
        title={t('auth.signin.title')}
      >
        <form className="grid gap-5" noValidate onSubmit={onSubmit}>
          <FormError translationKey={submitError} />
          <TextField
            autoComplete="email"
            errorCodes={getFieldErrorCodes(errors.email)}
            id="signin-email"
            label={t('auth.fields.email')}
            maxLength={254}
            placeholder={t('auth.fields.emailPlaceholder')}
            registration={register('email')}
            required
            type="email"
          />
          <TextField
            autoComplete="current-password"
            errorCodes={getFieldErrorCodes(errors.password)}
            id="signin-password"
            label={t('auth.fields.password')}
            placeholder={t('auth.fields.passwordPlaceholder')}
            registration={register('password')}
            required
            type="password"
          />
          <label className="flex min-h-8 cursor-pointer items-center gap-3 text-sm text-stone-700">
            <input
              className="size-4 rounded border-stone-300 accent-stone-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              type="checkbox"
              {...register('rememberMe')}
            />
            <span>{t('auth.signin.rememberMe')}</span>
          </label>
          <SubmitButton
            pending={isSubmitting || signIn.isPending}
            pendingLabel={t('common.signingIn')}
          >
            {t('auth.signin.submit')}
          </SubmitButton>
        </form>
      </AuthCard>
    </AuthFormLayout>
  );
}
