import { ApiError } from '@glucotrack/api-client';
import type { LoginInput } from '@glucotrack/shared-types';
import { loginSchema, type LoginFormInput } from '@glucotrack/validation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Alert, Button, Checkbox, PasswordField, TextField } from '../../components/ui/index.ts';
import { api } from '../../lib/api.ts';
import { AuthPage } from './AuthPage.tsx';
import { authErrorMessage } from './errors.ts';
import { safeReturnTo, sessionQueryKey } from './session.ts';
import { useZodForm } from './useZodForm.ts';

type Step = 'credentials' | 'authenticator' | 'recovery';

export function LoginPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>('credentials');
  const [code, setCode] = useState('');
  const [resent, setResent] = useState(false);

  const form = useZodForm(loginSchema, { email: '', password: '', rememberMe: false });
  const credentials = form.watch();

  const login = useMutation({
    mutationFn: (input: LoginInput) => api.auth.loginWithCookie(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: sessionQueryKey });
      void navigate(safeReturnTo(params.get('returnTo')), { replace: true });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'auth.two_factor_required') {
        setStep('authenticator');
      }
    },
  });

  const resend = useMutation({
    mutationFn: () => api.auth.resendConfirmation(credentials.email),
    onSuccess: () => setResent(true),
  });

  const submitCredentials = form.handleSubmit((values: LoginFormInput) => login.mutate(values));

  const submitCode = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;
    login.mutate({
      ...credentials,
      ...(step === 'authenticator' ? { twoFactorCode: trimmed } : { recoveryCode: trimmed }),
    });
  };

  const errorCode = login.error instanceof ApiError ? login.error.code : undefined;
  const showError = login.isError && errorCode !== 'auth.two_factor_required';
  const notConfirmed = errorCode === 'auth.email_not_confirmed';

  if (step !== 'credentials') {
    const authenticator = step === 'authenticator';
    return (
      <AuthPage
        title={t('login.twoFactorTitle')}
        subtitle={authenticator ? t('login.twoFactorHint') : t('login.recoveryHint')}
      >
        <form onSubmit={submitCode} noValidate className="flex flex-col gap-4">
          {showError && <Alert tone="critical" title={authErrorMessage(t, login.error)} />}
          <TextField
            key={step}
            label={authenticator ? t('login.twoFactorCode') : t('login.recoveryCode')}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="one-time-code"
            inputMode={authenticator ? 'numeric' : 'text'}
            autoFocus
            required
          />
          <Button type="submit" loading={login.isPending} loadingLabel={t('login.submitting')}>
            {t('login.verify')}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setCode('');
              login.reset();
              setStep(authenticator ? 'recovery' : 'authenticator');
            }}
          >
            {authenticator ? t('login.useRecovery') : t('login.useAuthenticator')}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setCode('');
              login.reset();
              setStep('credentials');
            }}
          >
            {t('login.back')}
          </Button>
        </form>
      </AuthPage>
    );
  }

  return (
    <AuthPage
      title={t('login.title')}
      subtitle={t('login.subtitle')}
      footer={
        <>
          {t('login.noAccount')}{' '}
          <Link to="/register" className="font-semibold text-clinical-blue-text underline">
            {t('login.register')}
          </Link>
        </>
      }
    >
      <form onSubmit={submitCredentials} noValidate className="flex flex-col gap-4">
        {notConfirmed ? (
          <Alert
            tone="warning"
            title={t('login.notConfirmed.title')}
            action={
              resent ? undefined : (
                <Button
                  variant="secondary"
                  loading={resend.isPending}
                  onClick={() => resend.mutate()}
                >
                  {t('login.notConfirmed.resend')}
                </Button>
              )
            }
          >
            {resent ? t('login.notConfirmed.resent') : t('login.notConfirmed.body')}
          </Alert>
        ) : (
          showError && <Alert tone="critical" title={authErrorMessage(t, login.error)} />
        )}
        <TextField
          label={t('login.email')}
          type="email"
          autoComplete="email"
          required
          error={form.fieldError('email')}
          {...form.register('email')}
        />
        <PasswordField
          label={t('login.password')}
          autoComplete="current-password"
          required
          error={form.fieldError('password')}
          {...form.register('password')}
        />
        <Checkbox label={t('login.rememberMe')} {...form.register('rememberMe')} />
        <Button type="submit" loading={login.isPending} loadingLabel={t('login.submitting')}>
          {t('login.submit')}
        </Button>
        <Link
          to="/forgot-password"
          className="self-center py-2 font-medium text-clinical-blue-text underline"
        >
          {t('login.forgot')}
        </Link>
      </form>
    </AuthPage>
  );
}
