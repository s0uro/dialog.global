import { useTranslation } from 'react-i18next';
import { moduleNav, type ModuleId } from '../../components/shell/navigation.ts';
import { Alert, Card, PageHeader } from '../../components/ui/index.ts';
import { AvailabilityBadge } from './AvailabilityBadge.tsx';

/**
 * Page for a module that is not implemented yet. It states the plan and the phase honestly,
 * records nothing and shows no sample data.
 */
export function ModulePage({ module }: { module: ModuleId }) {
  const { t } = useTranslation('shell');
  const item = moduleNav.find((m) => m.id === module)!;
  const Icon = item.icon;
  const features = t(`modules.${module}.features`, { returnObjects: true }) as string[];
  const safety = t(`modules.${module}.safety`, { defaultValue: '' });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t(`nav.${module}`)}
        description={t(`modules.${module}.description`)}
        actions={<AvailabilityBadge availability={item.availability} />}
      />
      <div className="flex flex-col items-center rounded-lg border border-dashed border-border-strong bg-surface px-6 py-10 text-center">
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-full bg-navy-subtle text-navy"
        >
          <Icon size={24} />
        </span>
        <h2 className="mt-4 text-h2 text-navy">{t('module.notYet')}</h2>
        <p className="mt-2 max-w-prose text-body text-text-secondary">
          {t('module.nothingRecorded')}
        </p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t('module.willInclude')}>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-body text-text marker:text-text-secondary">
            {features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </Card>
        {safety && (
          <div>
            <Alert tone="warning" title={t('module.safety')}>
              {safety}
            </Alert>
          </div>
        )}
      </div>
    </div>
  );
}
