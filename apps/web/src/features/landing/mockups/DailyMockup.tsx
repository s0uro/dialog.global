import { Check, Clock, Pill, Syringe, Utensils } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../lib/cn.ts';
import { ExampleBadge } from './ExampleBadge.tsx';

export type DailyPanel = 'meals' | 'insulin' | 'medication';

function Row({
  time,
  title,
  detail,
  trailing,
}: {
  time: string;
  title: string;
  detail?: string;
  trailing?: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 border-b border-border py-3 last:border-0">
      <span className="numeric w-11 shrink-0 text-caption text-text-secondary">{time}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-label text-text">{title}</span>
        {detail && (
          <span className="block truncate text-caption text-text-secondary">{detail}</span>
        )}
      </span>
      {trailing}
    </li>
  );
}

function MealsPanel() {
  const { t } = useTranslation('landing');
  return (
    <>
      <div className="grid grid-cols-4 gap-2 rounded-xl bg-background p-3 text-center">
        {[
          ['142 g', t('mockup.carbs')],
          ['68 g', t('mockup.protein')],
          ['51 g', t('mockup.fat')],
          ['1,640', 'kcal'],
        ].map(([v, l]) => (
          <div key={l} className="min-w-0">
            <p className="numeric text-label text-navy">{v}</p>
            <p className="truncate text-[0.6875rem] text-text-secondary">{l}</p>
          </div>
        ))}
      </div>
      <ul className="mt-2">
        <Row time="08:10" title={t('mockup.breakfast')} detail="45 g" />
        <Row time="13:05" title={t('mockup.lunch')} detail="62 g" />
        <Row time="16:30" title={t('mockup.snack')} detail="18 g" />
        <Row time="19:20" title={t('mockup.dinner')} detail="17 g" />
      </ul>
    </>
  );
}

function InsulinPanel() {
  const { t } = useTranslation('landing');
  const tag = (
    <span className="rounded-full bg-background px-2 py-0.5 text-[0.6875rem] text-text-secondary">
      {t('mockup.recorded')}
    </span>
  );
  return (
    <ul>
      <Row time="07:55" title={t('mockup.rapidActing')} detail="4 u" trailing={tag} />
      <Row time="13:10" title={t('mockup.rapidActing')} detail="5 u" trailing={tag} />
      <Row time="19:05" title={t('mockup.rapidActing')} detail="4 u" trailing={tag} />
      <Row time="22:30" title={t('mockup.longActing')} detail="14 u" trailing={tag} />
    </ul>
  );
}

function MedicationPanel() {
  const { t } = useTranslation('landing');
  return (
    <ul>
      <Row
        time="08:00"
        title={t('mockup.metformin')}
        detail={t('mockup.morning')}
        trailing={
          <span className="inline-flex items-center gap-1 rounded-full bg-success-surface px-2 py-0.5 text-[0.6875rem] text-teal-text">
            <Check size={12} /> {t('mockup.taken')}
          </span>
        }
      />
      <Row
        time="20:00"
        title={t('mockup.metformin')}
        detail={t('mockup.evening')}
        trailing={
          <span className="inline-flex items-center gap-1 rounded-full bg-background px-2 py-0.5 text-[0.6875rem] text-text-secondary">
            <Clock size={12} /> {t('mockup.scheduled')}
          </span>
        }
      />
    </ul>
  );
}

const panels: Record<
  DailyPanel,
  { Icon: typeof Utensils; titleKey: string; Body: () => React.ReactNode }
> = {
  meals: { Icon: Utensils, titleKey: 'mockup.meals', Body: MealsPanel },
  insulin: { Icon: Syringe, titleKey: 'mockup.insulin', Body: InsulinPanel },
  medication: { Icon: Pill, titleKey: 'mockup.medication', Body: MedicationPanel },
};

/**
 * Example "today" screen for meals, insulin records and medication. With `active`, all three
 * panels are stacked and cross-fade (sticky showcase); with `only`, a single panel is shown.
 */
export function DailyMockup({ active, only }: { active?: DailyPanel; only?: DailyPanel }) {
  const { t } = useTranslation('landing');
  const keys = only ? [only] : (Object.keys(panels) as DailyPanel[]);
  return (
    <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-5 shadow-[0_40px_80px_-32px_rgb(22_50_79/0.35)]">
      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="text-h3 text-navy">{t('mockup.today')}</p>
        <ExampleBadge />
      </div>
      <div aria-hidden="true" className="grid min-w-0">
        {keys.map((key) => {
          const { Icon, titleKey, Body } = panels[key];
          const visible = only !== undefined || key === active;
          return (
            <div
              key={key}
              className={cn(
                'min-w-0 [grid-area:1/1] transition-[opacity,transform] duration-700 ease-out',
                visible ? 'opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
              )}
            >
              <p className="mb-2 flex items-center gap-2 text-label text-navy">
                <Icon size={16} /> {t(titleKey)}
              </p>
              <Body />
            </div>
          );
        })}
      </div>
    </div>
  );
}
