import {
  Activity,
  ChartLine,
  CircleCheck,
  Droplet,
  FileText,
  LayoutGrid,
  Pill,
  Utensils,
} from 'lucide-react';
import { colors } from '@glucotrack/design-tokens';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../lib/cn.ts';
import { EntryChart } from './EntryChart.tsx';
import { EntryPanel } from './EntryPanel.tsx';
import {
  exampleStats,
  formatHour,
  isInRange,
  readingsAfterEntry,
  readingsBeforeEntry,
} from './exampleData.ts';
import { finalEntryState, type EntryDemoState } from './useEntryDemo.ts';

/** Small ring for time in range (example value). */
function Ring({ value }: { value: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
      <circle cx="32" cy="32" r={r} fill="none" stroke={colors.border} strokeWidth="7" />
      <circle
        cx="32"
        cy="32"
        r={r}
        fill="none"
        stroke={colors.teal}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={`${(value / 100) * c} ${c}`}
      />
    </svg>
  );
}

function Bar({
  label,
  value,
  unit,
  share,
}: {
  label: string;
  value: number;
  unit: string;
  share: number;
}) {
  return (
    <div>
      <div className="flex justify-between text-caption">
        <span className="text-text-secondary">{label}</span>
        <span className="numeric text-text">
          {value} {unit}
        </span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-background">
        <div className="h-full rounded-full bg-clinical-blue" style={{ width: `${share}%` }} />
      </div>
    </div>
  );
}

const sidebarIcons = [LayoutGrid, Droplet, Utensils, Pill, Activity, FileText];

/**
 * Example DIALOG dashboard (all values are examples). Decorative: rendered inside
 * ProductShowcase, which hides it from assistive technology and labels it "Example data".
 * Narrow screens get a simplified composition rather than a shrunken desktop.
 */
/** A value that briefly highlights when the example entry changes it. */
function Changed({
  on,
  children,
  className,
}: {
  on: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'rounded-md transition-[background-color,box-shadow] duration-700',
        on ? 'bg-info-surface shadow-[0_0_0_4px_var(--color-info-surface)]' : 'bg-transparent',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function DashboardMockup({
  variant = 'full',
  entry = finalEntryState,
}: {
  variant?: 'full' | 'compact';
  /** State of the example manual entry; static (already saved) unless the hero animates it. */
  entry?: EntryDemoState;
}) {
  const { t } = useTranslation('landing');
  const saved = entry.phase === 'saved';
  const readings = saved ? readingsAfterEntry : readingsBeforeEntry;
  const latest = readings.at(-1)!;
  const stats = exampleStats(readings);
  const flash = entry.justSaved;
  return (
    <div className="flex bg-background/40 text-left">
      <div className="hidden w-14 shrink-0 flex-col items-center gap-3 border-r border-border bg-surface py-4 md:flex">
        <span className="mb-2 flex size-8 items-center justify-center rounded-lg bg-navy">
          <img src="/favicon.svg" alt="" className="size-5" />
        </span>
        {sidebarIcons.map((Icon, i) => (
          <span
            key={i}
            className={`flex size-9 items-center justify-center rounded-lg ${i === 0 ? 'bg-navy-subtle text-navy' : 'text-text-secondary'}`}
          >
            <Icon size={18} />
          </span>
        ))}
      </div>

      <div className="min-w-0 flex-1 space-y-3 p-3 sm:space-y-4 sm:p-5">
        <div className="flex items-baseline justify-between">
          <p className="text-h3 text-navy">{t('mockup.today')}</p>
          <p className="text-caption text-text-secondary">mg/dL</p>
        </div>

        <div className="grid gap-3 sm:gap-4 lg:grid-cols-3">
          <div className="relative rounded-xl border border-border bg-surface p-4 lg:col-span-2">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-caption text-text-secondary">{t('mockup.latest')}</p>
                <p className="numeric text-metric text-navy">
                  <Changed on={flash} className="px-1 -mx-1">
                    {latest.value}
                  </Changed>{' '}
                  <span className="text-body-sm font-semibold text-text-secondary">mg/dL</span>
                </p>
              </div>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-caption',
                  isInRange(latest.value)
                    ? 'bg-success-surface text-teal-text'
                    : 'bg-warning-surface text-warning-text',
                )}
              >
                <CircleCheck size={14} />
                {t('mockup.inRange')} · {formatHour(latest.hour)} ·{' '}
                {t(latest.source === 'manual' ? 'mockup.manual' : 'mockup.cgm')}
              </span>
            </div>
            <EntryChart saved={saved} highlight={flash} />
            <p className="mt-1 text-caption text-text-secondary">{t('mockup.target')}</p>
            <EntryPanel entry={entry} />
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-xl border border-border bg-surface p-4 lg:grid-cols-1 lg:content-center">
            <div className="col-span-3 hidden items-center gap-3 lg:flex">
              <Ring value={stats.timeInRange} />
              <div>
                <p className="numeric text-metric-sm text-navy">
                  <Changed on={flash}>{stats.timeInRange}%</Changed>
                </p>
                <p className="text-caption text-text-secondary">{t('mockup.timeInRange')}</p>
              </div>
            </div>
            {[
              [t('mockup.timeInRange'), `${stats.timeInRange}%`, 'lg:hidden'],
              [t('mockup.average'), String(stats.average), ''],
              [t('mockup.readings'), String(stats.count), ''],
            ].map(([label, value, cls]) => (
              <div key={label} className={cls}>
                <p className="numeric text-h2 text-navy">
                  <Changed on={flash}>{value}</Changed>
                </p>
                <p className="text-caption leading-tight text-text-secondary">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {variant === 'full' && (
          <div className="hidden gap-4 sm:grid sm:grid-cols-3">
            <div className="space-y-2.5 rounded-xl border border-border bg-surface p-4">
              <p className="flex items-center gap-2 text-label text-navy">
                <Utensils size={15} /> {t('mockup.nutrition')}
              </p>
              <Bar label={t('mockup.carbs')} value={142} unit="g" share={71} />
              <Bar label={t('mockup.protein')} value={68} unit="g" share={54} />
              <Bar label={t('mockup.fat')} value={51} unit="g" share={42} />
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="flex items-center gap-2 text-label text-navy">
                <Pill size={15} /> {t('mockup.insulin')}
              </p>
              <p className="numeric mt-3 text-metric-sm text-navy">3</p>
              <p className="text-caption text-text-secondary">{t('mockup.recorded')}</p>
              <div className="mt-3 flex gap-1.5">
                {['07:55', '13:10', '19:05'].map((time) => (
                  <span
                    key={time}
                    className="numeric rounded-md bg-background px-1.5 py-0.5 text-caption text-text-secondary"
                  >
                    {time}
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="flex items-center gap-2 text-label text-navy">
                <ChartLine size={15} /> {t('mockup.activity')}
              </p>
              <p className="numeric mt-3 text-metric-sm text-navy">6,240</p>
              <p className="text-caption text-text-secondary">{t('mockup.steps')}</p>
              <div className="mt-3 flex h-8 items-end gap-1">
                {[40, 65, 30, 80, 55, 90, 62].map((h, i) => (
                  <span
                    key={i}
                    className="flex-1 rounded-sm bg-teal/70"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
