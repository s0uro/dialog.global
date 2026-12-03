import { ApiError } from '@glucotrack/api-client';
import { resetPasswordSchema, type ResetPasswordInput } from '@glucotrack/validation';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { Alert, Button, PasswordField } from '../../components/ui/index.ts';
import { api } from '../../lib/api.ts';
import { AuthPage } from './AuthPage.tsx';
import { applyServerFieldErrors, authErrorMessage } from './errors.ts';
import { useZodForm } from './useZodForm.ts';

export function ResetPasswordPage() {
  const { t } = useTranslation('auth');
  const [params] = useSearchParams();
  const email = params.get('email');
  const code = params.get('code');
  const form = useZodForm(resetPasswordSchema, { password: '', confirmPassword: '' });

  const reset = useMutation({
    mutationFn: (values: ResetPasswordInput) =>
      api.auth.resetPassword(email ?? '', code ?? '', values.password),
    onError: (error) => applyServerFieldErrors(error, form.setError, { newPassword: 'password' }),
  });

  const linkClass =
    'inline-flex min-h-11 items-center font-semibold text-clinical-blue-text underline';
  const invalid =
    !email ||
    !code ||
    (reset.error instanceof ApiError && reset.error.code === 'auth.invalid_token');

  if (invalid) {
    return (
      <AuthPage title={t('reset.title')}>
        <Alert
          tone="critical"
          title={t('reset.invalid.title')}
          action={
            <Link to="/forgot-password" className={linkClass}>
              {t('reset.requestNew')}
            </Link>
          }
        >
          {t('reset.invalid.body')}
        </Alert>
      </AuthPage>
    );
  }

  if (reset.isSuccess) {
    return (
      <AuthPage title={t('reset.title')}>
        <Alert
          tone="success"
          title={t('reset.success.title')}
          action={
            <Link to="/login" className={linkClass}>
              {t('reset.signIn')}
            </Link>
          }
        >
          {t('reset.success.body')}
        </Alert>
      </AuthPage>
    );
  }

  const otherError =
    reset.isError && !(reset.error instanceof ApiError && reset.error.isValidation);
  return (
    <AuthPage title={t('reset.title')}>
      <form
        onSubmit={form.handleSubmit((v) => reset.mutate(v))}
        noValidate
        className="flex flex-col gap-4"
      >
        {otherError && <Alert tone="critical" title={authErrorMessage(t, reset.error)} />}
        {/* Lets password managers associate the new password with the account. */}
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        <PasswordField
          label={t('reset.password')}
          hint={t('register.passwordHint')}
          autoComplete="new-password"
          required
          error={form.fieldError('password')}
          {...form.register('password')}
        />
        <PasswordField
          label={t('reset.confirmPassword')}
          autoComplete="new-password"
          required
          error={form.fieldError('confirmPassword')}
          {...form.register('confirmPassword')}
        />
        <Button type="submit" loading={reset.isPending}>
          {t('reset.submit')}
        </Button>
      </form>
    </AuthPage>
  );
}
