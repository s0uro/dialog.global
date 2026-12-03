import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Alert } from '../../components/ui/index.ts';
import { AuthPage } from '../auth/AuthPage.tsx';

export function AccountDeletedPage() {
  const { t } = useTranslation('account');
  return (
    <AuthPage title={t('settings.delete.done.title')}>
      <Alert
        tone="success"
        title={t('settings.delete.done.title')}
        action={
          <Link
            to="/"
            className="inline-flex min-h-11 items-center font-semibold text-clinical-blue-text underline"
          >
            {t('settings.delete.home')}
          </Link>
        }
      >
        {t('settings.delete.done.body')}
      </Alert>
    </AuthPage>
  );
}
