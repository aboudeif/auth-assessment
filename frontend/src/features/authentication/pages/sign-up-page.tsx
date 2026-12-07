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
import { useSignUp } from '../hooks/use-auth-actions';
import {
  AUTH_POLICY_LIMITS,
  type SignUpFormValues,
  signUpSchema,
  toSignUpPayload,
} from '../schemas/auth-schemas';

export function SignUpPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const signUp = useSignUp();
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
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: '', name: '', password: '' },
    mode: 'onBlur',
    criteriaMode: 'all',
  });

  const onSubmit = handleSubmit(async (values) => {
    if (submissionLock.current) return;
    submissionLock.current = true;
    setSubmitError(undefined);
    try {
      await signUp.mutateAsync(toSignUpPayload(values));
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
        description={t('auth.signup.description')}
        footer={
          <p>
            {t('auth.signup.haveAccount')}{' '}
            <Link
              className="font-semibold text-stone-950 underline decoration-amber-500 underline-offset-4 hover:text-amber-800"
              to="/signin"
            >
              {t('auth.signup.signInLink')}
            </Link>
          </p>
        }
        title={t('auth.signup.title')}
      >
        <form className="grid gap-5" noValidate onSubmit={onSubmit}>
          <FormError translationKey={submitError} />
          <TextField
            autoComplete="email"
            errorCodes={getFieldErrorCodes(errors.email)}
            id="signup-email"
            label={t('auth.fields.email')}
            maxLength={AUTH_POLICY_LIMITS.emailMaxLength}
            placeholder={t('auth.fields.emailPlaceholder')}
            registration={register('email')}
            required
            type="email"
          />
          <TextField
            autoComplete="name"
            errorCodes={getFieldErrorCodes(errors.name)}
            errorValues={{
              minLength: AUTH_POLICY_LIMITS.nameMinLength,
              maxLength: AUTH_POLICY_LIMITS.nameMaxLength,
            }}
            id="signup-name"
            label={t('auth.fields.name')}
            maxLength={AUTH_POLICY_LIMITS.nameMaxLength}
            minLength={AUTH_POLICY_LIMITS.nameMinLength}
            placeholder={t('auth.fields.namePlaceholder')}
            registration={register('name')}
            required
            type="text"
          />
          <div className="grid gap-2">
            <TextField
              autoComplete="new-password"
              describedBy="signup-password-hint"
              errorCodes={getFieldErrorCodes(errors.password)}
              errorValues={{
                minLength: AUTH_POLICY_LIMITS.passwordMinLength,
                maxLength: AUTH_POLICY_LIMITS.passwordMaxLength,
              }}
              id="signup-password"
              label={t('auth.fields.password')}
              maxLength={AUTH_POLICY_LIMITS.passwordMaxLength}
              minLength={AUTH_POLICY_LIMITS.passwordMinLength}
              placeholder={t('auth.fields.passwordPlaceholder')}
              registration={register('password')}
              required
              type="password"
            />
            <p className="text-xs leading-5 text-stone-500" id="signup-password-hint">
              {t('auth.signup.passwordHint', { minLength: AUTH_POLICY_LIMITS.passwordMinLength })}
            </p>
          </div>
          <SubmitButton
            pending={isSubmitting || signUp.isPending}
            pendingLabel={t('common.creatingAccount')}
          >
            {t('auth.signup.submit')}
          </SubmitButton>
        </form>
      </AuthCard>
    </AuthFormLayout>
  );
}
