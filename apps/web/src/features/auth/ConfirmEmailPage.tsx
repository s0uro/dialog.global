import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { Alert, Spinner } from '../../components/ui/index.ts';
import { api } from '../../lib/api.ts';
import { AuthPage } from './AuthPage.tsx';

export function ConfirmEmailPage() {
  const { t } = useTranslation('auth');
  const [params] = useSearchParams();
  const userId = params.get('userId');
  const code = params.get('code');
  const started = useRef(false);

  const confirm = useMutation({
    mutationFn: () => api.auth.confirmEmail(userId ?? '', code ?? ''),
  });

  useEffect(() => {
    // Confirm once, even under React StrictMode's double effects.
    if (!started.current && userId && code) {
      started.current = true;
      confirm.mutate();
    }
  }, [userId, code, confirm]);

  const invalidLink = !userId || !code;
  const signInLink = (
    <Link
      to="/login"
      className="inline-flex min-h-11 items-center font-semibold text-clinical-blue-text underline"
    >
      {t('confirm.signIn')}
    </Link>
  );

  return (
    <AuthPage title={t('confirm.title')}>
      {invalidLink || confirm.isError ? (
        <Alert tone="critical" title={t('confirm.failed.title')} action={signInLink}>
          {t('confirm.failed.body')}
        </Alert>
      ) : confirm.isSuccess ? (
        <Alert tone="success" title={t('confirm.success.title')} action={signInLink}>
          {t('confirm.success.body')}
        </Alert>
      ) : (
        <div className="flex items-center gap-3 text-text">
          <Spinner size="sm" />
          <span>{t('confirm.confirming')}</span>
        </div>
      )}
    </AuthPage>
  );
}
