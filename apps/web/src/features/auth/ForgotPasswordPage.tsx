import { emailOnlySchema, type EmailOnlyInput } from '@glucotrack/validation';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Alert, Button, TextField } from '../../components/ui/index.ts';
import { api } from '../../lib/api.ts';
import { AuthPage } from './AuthPage.tsx';
import { authErrorMessage } from './errors.ts';
import { useZodForm } from './useZodForm.ts';

export function ForgotPasswordPage() {
  const { t } = useTranslation('auth');
  const form = useZodForm(emailOnlySchema, { email: '' });
  const send = useMutation({
    mutationFn: (values: EmailOnlyInput) => api.auth.forgotPassword(values.email),
  });

  const back = (
    <Link to="/login" className="font-semibold text-clinical-blue-text underline">
      {t('forgot.back')}
    </Link>
  );

  if (send.isSuccess) {
    return (
      <AuthPage title={t('forgot.sent.title')} footer={back}>
        <p className="text-text">{t('forgot.sent.body', { email: send.variables.email })}</p>
      </AuthPage>
    );
  }

  return (
    <AuthPage title={t('forgot.title')} subtitle={t('forgot.body')} footer={back}>
      <form
        onSubmit={form.handleSubmit((v) => send.mutate(v))}
        noValidate
        className="flex flex-col gap-4"
      >
        {send.isError && <Alert tone="critical" title={authErrorMessage(t, send.error)} />}
        <TextField
          label={t('forgot.email')}
          type="email"
          autoComplete="email"
          required
          error={form.fieldError('email')}
          {...form.register('email')}
        />
        <Button type="submit" loading={send.isPending}>
          {t('forgot.submit')}
        </Button>
      </form>
    </AuthPage>
  );
}
