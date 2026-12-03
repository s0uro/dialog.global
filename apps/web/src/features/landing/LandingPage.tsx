import { useTranslation } from 'react-i18next';
import { Alert, Badge, Card, type BadgeTone } from '../../components/ui/index.ts';
import { ServiceStatus } from '../system/ServiceStatus.tsx';

type ModuleStatus = 'available' | 'inDevelopment' | 'planned';

/**
 * Honest delivery status per module. Update this list as modules ship; never mark a module
 * available before it meets the Definition of Done (docs/product/ROADMAP.md).
 */
const modules: { key: string; status: ModuleStatus }[] = [
  { key: 'glucose', status: 'inDevelopment' },
  { key: 'analytics', status: 'inDevelopment' },
  { key: 'nutrition', status: 'planned' },
  { key: 'insulin', status: 'planned' },
  { key: 'activity', status: 'planned' },
  { key: 'reports', status: 'planned' },
  { key: 'assistant', status: 'planned' },
  { key: 'devices', status: 'planned' },
];

const statusTone: Record<ModuleStatus, BadgeTone> = {
  available: 'success',
  inDevelopment: 'info',
  planned: 'neutral',
};

const principles = ['free', 'privacy', 'safety'] as const;

export function LandingPage() {
  const { t } = useTranslation(['landing', 'common']);

  return (
    <div className="flex flex-col gap-10">
      <section className="max-w-3xl">
        <p className="mb-2 font-semibold text-teal-text">{t('common:tagline')}</p>
        <h1 className="text-3xl font-bold leading-tight text-navy sm:text-4xl">{t('heroTitle')}</h1>
        <p className="mt-4 text-lg leading-relaxed">{t('heroBody')}</p>
      </section>

      <Alert tone="info" title={t('developmentNotice.title')}>
        {t('developmentNotice.body')}
      </Alert>

      <section aria-labelledby="principles-heading">
        <h2 id="principles-heading" className="mb-4 text-2xl font-semibold text-navy">
          {t('principlesTitle')}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {principles.map((key) => (
            <Card key={key} title={t(`principles.${key}.title`)} headingLevel={3}>
              <p>{t(`principles.${key}.body`)}</p>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="modules-heading">
        <h2 id="modules-heading" className="mb-4 text-2xl font-semibold text-navy">
          {t('modulesTitle')}
        </h2>
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {modules.map(({ key, status }) => (
            <li key={key} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <span>{t(`modules.${key}`)}</span>
              <Badge tone={statusTone[status]}>{t(`status.${status}`)}</Badge>
            </li>
          ))}
        </ul>
      </section>

      <ServiceStatus />
    </div>
  );
}
