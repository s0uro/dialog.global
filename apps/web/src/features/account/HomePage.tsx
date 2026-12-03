import { ShieldCheck } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Alert, Card } from '../../components/ui/index.ts';
import { useCurrentUser } from '../auth/session.ts';

export function HomePage() {
  const { t } = useTranslation(['account', 'common']);
  const { data: user } = useCurrentUser();
  useEffect(() => {
    document.title = `${t('nav.home')} · ${t('common:appName')}`;
  }, [t]);

  if (!user) return null;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold text-navy">
          {user.displayName
            ? t('home.greeting', { name: user.displayName })
            : t('home.greetingNoName')}
        </h1>
        <p className="mt-1 text-text-muted">{t('home.intro')}</p>
      </div>

      {user.twoFactorEnabled ? (
        <Alert tone="success" title={t('home.securityOn')} />
      ) : (
        <Alert
          tone="info"
          title={t('home.securityTitle')}
          action={
            <Link
              to="/app/settings#security"
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-navy px-4 font-semibold text-on-primary hover:bg-navy-hover"
            >
              <ShieldCheck aria-hidden="true" size={18} />
              {t('home.securityAction')}
            </Link>
          }
        >
          {t('home.securityBody')}
        </Alert>
      )}

      <Card title={t('home.nextTitle')}>
        <p className="text-text">{t('home.nextBody')}</p>
      </Card>
    </div>
  );
}
