import { colors } from '@glucotrack/design-tokens';
import { useId } from 'react';
import { readingsAfterEntry, TARGET } from './exampleData.ts';
import { smoothPath } from './GlucoseChart.tsx';

const W = 640;
const H = 200;
const MIN = 40;
const MAX = 240;
const x = (hour: number) => ((hour - 6) / 18) * W;
const y = (v: number) => 10 + (1 - (v - MIN) / (MAX - MIN)) * (H - 20);

/**
 * Compact example chart for the hero dashboard. The line up to the new reading is always in
 * the DOM; a clip reveals it up to "now", so saving the example entry extends the line to the
 * new point. The end marker is HTML so it stays round while the SVG stretches.
 */
export function EntryChart({ saved, highlight }: { saved: boolean; highlight: boolean }) {
  const clipId = useId();
  const points = readingsAfterEntry.map((r) => [x(r.hour), y(r.value)] as [number, number]);
  const line = smoothPath(points);
  const lastBefore = points.at(-2)!;
  const last = points.at(-1)!;
  const end = saved ? last : lastBefore;
  const area = `${line} L${last[0]},${H} L${points[0]![0]},${H} Z`;

  return (
    <div className="relative mt-3 h-24 w-full sm:h-32">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <clipPath id={clipId}>
            <rect
              x="0"
              y="0"
              width={W}
              height={H}
              className="transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `scaleX(${(end[0] + 2) / W})` }}
            />
          </clipPath>
          <linearGradient id={`${clipId}-area`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={colors.clinicalBlue} stopOpacity="0.2" />
            <stop offset="100%" stopColor={colors.clinicalBlue} stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect
          x="0"
          y={y(TARGET.high)}
          width={W}
          height={y(TARGET.low) - y(TARGET.high)}
          fill={colors.teal}
          opacity={0.08}
        />
        {[TARGET.high, TARGET.low].map((v) => (
          <line
            key={v}
            x1="0"
            x2={W}
            y1={y(v)}
            y2={y(v)}
            stroke={colors.teal}
            strokeOpacity={0.6}
            strokeDasharray="4 5"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <g clipPath={`url(#${clipId})`}>
          <path d={area} fill={`url(#${clipId}-area)`} />
          <path
            d={line}
            fill="none"
            stroke={colors.clinicalBlue}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      </svg>
      {/* "Now" marker: moves to the new reading once it is saved. */}
      <span
        className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-navy bg-surface transition-[left,top] duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ left: `${(end[0] / W) * 100}%`, top: `${(end[1] / H) * 100}%` }}
      >
        {highlight && (
          <span className="absolute -inset-2 animate-ping rounded-full border-2 border-clinical-blue motion-reduce:hidden" />
        )}
      </span>
    </div>
  );
}
