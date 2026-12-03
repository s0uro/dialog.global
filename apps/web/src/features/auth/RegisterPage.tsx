import { resolveLanguage } from '@glucotrack/i18n';
import { registerSchema, type RegisterFormInput } from '@glucotrack/validation';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Alert, Button, Checkbox, PasswordField, TextField } from '../../components/ui/index.ts';
import { api } from '../../lib/api.ts';
import { AuthPage } from './AuthPage.tsx';
import { applyServerFieldErrors, authErrorMessage } from './errors.ts';
import { useZodForm } from './useZodForm.ts';

export function RegisterPage() {
  const { t, i18n } = useTranslation('auth');
  const [submittedEmail, setSubmittedEmail] = useState<string>();
  const [resent, setResent] = useState(false);

  const form = useZodForm(registerSchema, {
    email: '',
    displayName: '',
    password: '',
    confirmPassword: '',
    acceptDisclaimer: false as unknown as true,
  });

  const register = useMutation({
    mutationFn: (values: RegisterFormInput) =>
      api.auth.register({
        email: values.email,
        password: values.password,
        ...(values.displayName ? { displayName: values.displayName } : {}),
        preferredLanguage: resolveLanguage(i18n.resolvedLanguage),
      }),
    onSuccess: (_, values) => setSubmittedEmail(values.email),
    onError: (error) =>
      applyServerFieldErrors(error, form.setError, {
        email: 'email',
        password: 'password',
        displayName: 'displayName',
      }),
  });

  const resend = useMutation({
    mutationFn: (email: string) => api.auth.resendConfirmation(email),
    onSuccess: () => setResent(true),
  });

  if (submittedEmail) {
    return (
      <AuthPage title={t('register.checkEmail.title')}>
        <div className="flex flex-col gap-4">
          <p className="text-text">{t('register.checkEmail.body', { email: submittedEmail })}</p>
          {resent ? (
            <Alert tone="success" title={t('register.checkEmail.resent')} />
          ) : (
            <Button
              variant="secondary"
              loading={resend.isPending}
              onClick={() => resend.mutate(submittedEmail)}
            >
              {t('register.checkEmail.resend')}
            </Button>
          )}
          <Link
            to="/login"
            className="self-center py-2 font-semibold text-clinical-blue-text underline"
          >
            {t('register.signIn')}
          </Link>
        </div>
      </AuthPage>
    );
  }

  const serverError =
    register.isError && !(register.error as { isValidation?: boolean }).isValidation;

  return (
    <AuthPage
      title={t('register.title')}
      subtitle={t('register.subtitle')}
      footer={
        <>
          {t('register.haveAccount')}{' '}
          <Link to="/login" className="font-semibold text-clinical-blue-text underline">
            {t('register.signIn')}
          </Link>
        </>
      }
    >
      <form
        onSubmit={form.handleSubmit((values) => register.mutate(values))}
        noValidate
        className="flex flex-col gap-4"
      >
        {serverError && <Alert tone="critical" title={authErrorMessage(t, register.error)} />}
        <TextField
          label={t('register.displayName')}
          hint={t('register.displayNameHint')}
          autoComplete="given-name"
          error={form.fieldError('displayName')}
          {...form.register('displayName')}
        />
        <TextField
          label={t('register.email')}
          type="email"
          autoComplete="email"
          required
          error={form.fieldError('email')}
          {...form.register('email')}
        />
        <PasswordField
          label={t('register.password')}
          hint={t('register.passwordHint')}
          autoComplete="new-password"
          required
          error={form.fieldError('password')}
          {...form.register('password')}
        />
        <PasswordField
          label={t('register.confirmPassword')}
          autoComplete="new-password"
          required
          error={form.fieldError('confirmPassword')}
          {...form.register('confirmPassword')}
        />
        <Checkbox
          label={t('register.acceptDisclaimer')}
          error={form.fieldError('acceptDisclaimer')}
          {...form.register('acceptDisclaimer')}
        />
        <Button type="submit" loading={register.isPending} loadingLabel={t('register.submitting')}>
          {t('register.submit')}
        </Button>
      </form>
    </AuthPage>
  );
}
