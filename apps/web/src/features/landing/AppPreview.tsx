import { CircleCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { colors } from '@glucotrack/design-tokens';

/**
 * Decorative illustration of the planned glucose view. Every value here is an EXAMPLE: the
 * card carries a visible "Example" badge and a caption saying so, and the chart itself is hidden
 * from assistive technology so it is never mistaken for the user's data.
 */
const EXAMPLE_READINGS_MG_DL = [96, 88, 104, 142, 168, 151, 123, 110, 132, 176, 158, 128, 112];
const WIDTH = 320;
const HEIGHT = 140;
const MIN = 40;
const MAX = 260;

const y = (value: number) => HEIGHT - ((value - MIN) / (MAX - MIN)) * HEIGHT;
const x = (index: number) => (index / (EXAMPLE_READINGS_MG_DL.length - 1)) * WIDTH;

export function AppPreview() {
  const { t } = useTranslation('landing');
  const points = EXAMPLE_READINGS_MG_DL.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const lastIndex = EXAMPLE_READINGS_MG_DL.length - 1;

  return (
    <figure className="relative mx-auto w-full max-w-md">
      <div
        aria-hidden="true"
        className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-info-surface to-success-surface"
      />
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-overlay">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-text-muted">{t('preview.title')}</p>
          <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-semibold text-text-muted">
            {t('preview.label')}
          </span>
        </div>

        <div className="mt-3 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm text-text-muted">{t('preview.latest')}</p>
            <p className="numeric text-4xl font-bold text-navy">
              112 <span className="text-base font-semibold text-text-muted">mg/dL</span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-success-surface px-3 py-1 text-sm font-semibold text-teal-text">
            <CircleCheck aria-hidden="true" size={16} />
            {t('preview.inRange')}
          </span>
        </div>

        <svg
          aria-hidden="true"
          focusable="false"
          viewBox={`0 -6 ${WIDTH} ${HEIGHT + 12}`}
          className="mt-4 h-36 w-full overflow-visible"
        >
          <rect
            x={0}
            y={y(180)}
            width={WIDTH}
            height={y(70) - y(180)}
            fill={colors.teal}
            opacity={0.1}
          />
          <line
            x1={0}
            x2={WIDTH}
            y1={y(180)}
            y2={y(180)}
            stroke={colors.teal}
            strokeDasharray="4 4"
          />
          <line
            x1={0}
            x2={WIDTH}
            y1={y(70)}
            y2={y(70)}
            stroke={colors.teal}
            strokeDasharray="4 4"
          />
          <polyline
            points={points}
            fill="none"
            stroke={colors.clinicalBlue}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx={x(lastIndex)}
            cy={y(EXAMPLE_READINGS_MG_DL[lastIndex] ?? 0)}
            r={6}
            fill={colors.surface}
            stroke={colors.navy}
            strokeWidth={3}
          />
        </svg>
        <p className="mt-1 text-xs text-text-muted">{t('preview.target')}</p>

        <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4 text-center">
          {[
            [t('preview.timeInRange'), '86%'],
            [t('preview.average'), '130'],
            [t('preview.readings'), '13'],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-text-muted">{label}</dt>
              <dd className="numeric text-lg font-bold text-navy">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <figcaption className="mt-8 text-center text-sm text-text-muted">
        {t('preview.caption')}
      </figcaption>
    </figure>
  );
}
