import { formatDateTime } from '@glucotrack/i18n';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { moduleNav } from '../../components/shell/navigation.ts';
import { Alert, Card, PageHeader } from '../../components/ui/index.ts';
import { useCurrentUser } from '../auth/session.ts';
import { AvailabilityBadge } from '../modules/AvailabilityBadge.tsx';

export function OverviewPage() {
  const { t, i18n } = useTranslation(['shell', 'account']);
  const { data: user } = useCurrentUser();
  if (!user) return null;

  const today = formatDateTime(
    new Date(),
    i18n.resolvedLanguage ?? 'en',
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    {
      dateStyle: 'full',
    },
  );

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow={today}
        title={
          user.displayName
            ? t('overview.greeting', { name: user.displayName })
            : t('overview.greetingNoName')
        }
        description={t('overview.context')}
      />

      {!user.twoFactorEnabled && (
        <Alert
          tone="info"
          title={t('account:home.securityTitle')}
          action={
            <Link
              to="/app/settings#security"
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-navy px-4 font-semibold text-on-primary hover:bg-navy-hover"
            >
              <ShieldCheck aria-hidden="true" size={18} />
              {t('account:home.securityAction')}
            </Link>
          }
        >
          {t('account:home.securityBody')}
        </Alert>
      )}

      <section aria-labelledby="modules-heading" className="flex flex-col gap-4">
        <div>
          <h2 id="modules-heading" className="text-h2 text-navy">
            {t('overview.modulesTitle')}
          </h2>
          <p className="mt-1 max-w-prose text-body-sm text-text-muted">
            {t('overview.modulesBody')}
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {moduleNav.map((item) => {
            const Icon = item.icon;
            const name = t(`nav.${item.id}`);
            return (
              <li key={item.id}>
                <Link
                  to={item.to}
                  className="group flex h-full flex-col gap-3 rounded-lg border border-border bg-surface p-5 shadow-card transition-colors hover:border-border-strong"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span
                      aria-hidden="true"
                      className="flex size-10 items-center justify-center rounded-md bg-navy-subtle text-navy"
                    >
                      <Icon size={20} />
                    </span>
                    <AvailabilityBadge availability={item.availability} />
                  </span>
                  <span className="text-h3 text-navy">{name}</span>
                  <span className="flex-1 text-body-sm text-text-secondary">
                    {t(`modules.${item.id}.description`)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-label text-clinical-blue-text group-hover:underline">
                    {t('overview.open', { module: name })}
                    <ArrowRight aria-hidden="true" size={16} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <Card title={t('overview.accountTitle')}>
        <p className="text-body text-text-secondary">{t('overview.accountBody')}</p>
        <Link
          to="/app/settings"
          className="mt-3 inline-flex min-h-11 items-center gap-1 text-label text-clinical-blue-text underline"
        >
          {t('overview.accountAction')}
        </Link>
      </Card>
    </div>
  );
}
