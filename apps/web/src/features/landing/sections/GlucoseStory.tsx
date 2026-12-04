import { CircleCheck, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../lib/cn.ts';
import { SectionHeading } from '../FeatureStory.tsx';
import { ExampleBadge } from '../mockups/ExampleBadge.tsx';
import { GlucoseChart } from '../mockups/GlucoseChart.tsx';
import { exampleDay, formatHour, isInRange } from '../mockups/exampleData.ts';
import { ScrollReveal } from '../motion/ScrollReveal.tsx';
import { useInView } from '../motion/useInView.ts';

type Period = 'day' | 'week';

export function GlucoseStory() {
  const { t } = useTranslation('landing');
  const [period, setPeriod] = useState<Period>('day');
  const [chartRef, chartVisible] = useInView<HTMLDivElement>({ threshold: 0.3 });
  const points = t('glucose.points', { returnObjects: true }) as string[];
  const weekdays = t('glucose.weekdays', { returnObjects: true }) as string[];
  const history = exampleDay
    .filter((r) => r.context)
    .slice(-4)
    .reverse();

  return (
    <section
      id="features"
      aria-labelledby="glucose-heading"
      className="scroll-mt-20 py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <SectionHeading
            id="glucose-heading"
            eyebrow={t('glucose.eyebrow')}
            title={t('glucose.title')}
            body={t('glucose.body')}
            className="lg:col-span-6"
          />
          <ul className="space-y-5 self-end lg:col-span-6">
            {points.map((point, i) => (
              <ScrollReveal
                as="li"
                key={point}
                delay={200 + i * 100}
                className="flex gap-4 border-t border-border pt-5"
              >
                <span className="numeric text-label text-clinical-blue-text">0{i + 1}</span>
                <span className="text-body text-text">{point}</span>
              </ScrollReveal>
            ))}
          </ul>
        </div>

        <ScrollReveal variant="scale" className="mt-16">
          <figure className="overflow-hidden rounded-3xl border border-border bg-surface shadow-[0_40px_80px_-40px_rgb(22_50_79/0.35)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-7">
              <div
                role="group"
                aria-label={t('glucose.period')}
                className="inline-flex rounded-full bg-background p-1"
              >
                {(['day', 'week'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={period === p}
                    onClick={() => setPeriod(p)}
                    className={cn(
                      'min-h-10 rounded-full px-5 text-label transition-colors duration-300',
                      period === p
                        ? 'bg-surface text-navy shadow-card'
                        : 'text-text-muted hover:text-navy',
                    )}
                  >
                    {t(`glucose.${p}`)}
                  </button>
                ))}
              </div>
              <ExampleBadge />
            </div>

            <div className="grid lg:grid-cols-3">
              <div
                ref={chartRef}
                data-visible={chartVisible || undefined}
                className="p-4 sm:p-7 lg:col-span-2"
              >
                {/* Re-mounting on period change replays the line drawing. */}
                <GlucoseChart key={period} mode={period} weekdays={weekdays} />
                <p className="sr-only" aria-live="polite">
                  {t(period === 'day' ? 'glucose.chartDay' : 'glucose.chartWeek')}
                </p>
                <ul
                  aria-hidden="true"
                  className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-caption text-text-secondary"
                >
                  <li className="flex items-center gap-2">
                    <span className="h-3 w-5 rounded-sm border border-dashed border-teal bg-teal/10" />{' '}
                    {t('mockup.target')}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full border-2 border-navy" />{' '}
                    {t('mockup.manual')}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-0.5 w-5 rounded bg-clinical-blue" /> {t('mockup.cgm')}
                  </li>
                  <li className="flex items-center gap-2">
                    <TriangleAlert size={13} className="text-warning-text" />{' '}
                    {t('mockup.aboveRange')}
                  </li>
                </ul>
              </div>

              <div className="border-t border-border p-5 sm:p-7 lg:border-t-0 lg:border-l">
                <h3 className="text-label text-navy">{t('glucose.history')}</h3>
                <ul aria-hidden="true" className="mt-3">
                  {history.map((r) => {
                    const inRange = isInRange(r.value);
                    return (
                      <li
                        key={r.hour}
                        className="flex items-center gap-3 border-b border-border py-3.5 last:border-0"
                      >
                        <span className="numeric w-11 text-caption text-text-secondary">
                          {formatHour(r.hour)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="numeric block text-label text-text">
                            {r.value}{' '}
                            <span className="text-caption text-text-secondary">mg/dL</span>
                          </span>
                          <span className="block truncate text-caption text-text-secondary">
                            {t(`mockup.${r.context}`)} · {t(`mockup.${r.source}`)}
                          </span>
                        </span>
                        <span
                          className={cn(
                            'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[0.6875rem]',
                            inRange
                              ? 'bg-success-surface text-teal-text'
                              : 'bg-warning-surface text-warning-text',
                          )}
                        >
                          {inRange ? <CircleCheck size={12} /> : <TriangleAlert size={12} />}
                          {t(inRange ? 'mockup.inRange' : 'mockup.aboveRange')}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
            <figcaption className="border-t border-border px-5 py-3 text-caption text-text-secondary sm:px-7">
              {t('example.caption')}
            </figcaption>
          </figure>
        </ScrollReveal>
      </div>
    </section>
  );
}
