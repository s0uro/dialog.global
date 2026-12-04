import { CircleCheck, Droplet, House, Plus, User, Utensils } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ExampleBadge } from './ExampleBadge.tsx';
import { GlucoseChart } from './GlucoseChart.tsx';

/** Example of the DIALOG mobile home screen, mirroring the real five-tab app. Decorative. */
export function PhoneMockup() {
  const { t } = useTranslation('landing');
  const tabs = [
    { Icon: House, label: t('mockup.home'), active: true },
    { Icon: Droplet, label: t('mockup.glucose') },
    { Icon: Plus, label: t('mockup.add'), primary: true },
    { Icon: Utensils, label: t('mockup.nutrition') },
    { Icon: User, label: t('mockup.profile') },
  ];
  return (
    <div className="w-[15.5rem] rounded-[2.4rem] bg-navy p-2 shadow-[0_40px_80px_-24px_rgb(22_50_79/0.55)]">
      <div className="overflow-hidden rounded-[1.9rem] bg-background">
        <div aria-hidden="true" className="flex justify-center pt-2">
          <span className="h-5 w-20 rounded-full bg-navy" />
        </div>
        <div className="space-y-3 px-4 pb-3 pt-3">
          <div className="flex items-center justify-between">
            <p className="text-h3 text-navy">{t('mockup.today')}</p>
          </div>
          <ExampleBadge className="text-[0.6875rem]" />
          <div className="rounded-2xl bg-surface p-3 shadow-card">
            <p className="text-caption text-text-secondary">{t('mockup.latest')}</p>
            <p className="numeric text-metric-sm text-navy">
              112 <span className="text-caption text-text-secondary">mg/dL</span>
            </p>
            <span className="mt-1 inline-flex items-center gap-1 text-caption text-teal-text">
              <CircleCheck size={12} /> {t('mockup.inRange')}
            </span>
            <GlucoseChart compact className="mt-2 h-14 w-full" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-surface p-3 shadow-card">
              <p className="numeric text-h3 text-navy">142 g</p>
              <p className="text-caption text-text-secondary">{t('mockup.carbs')}</p>
            </div>
            <div className="rounded-2xl bg-surface p-3 shadow-card">
              <p className="numeric text-h3 text-navy">86%</p>
              <p className="text-caption leading-tight text-text-secondary">
                {t('mockup.timeInRange')}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-end justify-around border-t border-border bg-surface px-1 pb-3 pt-2">
          {tabs.map(({ Icon, label, active, primary }) => (
            <span key={label} className="flex w-11 flex-col items-center gap-0.5">
              {primary ? (
                <span className="-mt-4 flex size-9 items-center justify-center rounded-full bg-navy text-white">
                  <Icon size={18} />
                </span>
              ) : (
                <Icon size={17} className={active ? 'text-navy' : 'text-text-secondary'} />
              )}
              <span
                className={`truncate text-[0.5625rem] ${active ? 'text-navy' : 'text-text-secondary'}`}
              >
                {label}
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
