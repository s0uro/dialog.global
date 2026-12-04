import { colors } from '@glucotrack/design-tokens';
import type { GlucoseReading, RangeStatus } from '@glucotrack/shared-types';
import { useEffect, useRef, useState } from 'react';

const DEFAULT_WIDTH = 720;
const MIN_WIDTH = 280;
const PAD = { top: 16, right: 16, bottom: 30, left: 44 };

interface GlucoseTrendChartProps {
  readings: GlucoseReading[];
  /** Target range in the display unit. */
  targetLow: number;
  targetHigh: number;
  from: Date;
  to: Date;
  /** Accessible summary; the history table is the full text alternative. */
  label: string;
  formatTick: (date: Date) => string;
  formatValue: (value: number) => string;
}

const markerColor: Record<RangeStatus, string> = {
  inRange: colors.tealText,
  below: colors.criticalText,
  above: colors.warningText,
};

/** Marker shapes differ by status, so the chart does not rely on colour alone. */
function Marker({ x, y, status }: { x: number; y: number; status: RangeStatus }) {
  const fill = markerColor[status];
  if (status === 'inRange') return <circle cx={x} cy={y} r={4.5} fill={fill} />;
  const s = 6;
  const points =
    status === 'above'
      ? `${x},${y - s} ${x - s},${y + s * 0.7} ${x + s},${y + s * 0.7}`
      : `${x},${y + s} ${x - s},${y - s * 0.7} ${x + s},${y - s * 0.7}`;
  return <polygon points={points} fill={fill} />;
}

/** Readings plotted over time against the user's target band. */
export function GlucoseTrendChart({
  readings,
  targetLow,
  targetHigh,
  from,
  to,
  label,
  formatTick,
  formatValue,
}: GlucoseTrendChartProps) {
  // Drawn at the container's real width, so labels keep their size on small screens.
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(MIN_WIDTH, Math.round(entry.contentRect.width)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const W = width;
  const narrow = W < 520;
  const H = narrow ? 220 : 260;

  const values = readings.map((r) => r.displayValue);
  const lowest = Math.min(targetLow, ...values);
  const highest = Math.max(targetHigh, ...values);
  const span = highest - lowest || 1;
  const yMin = Math.max(0, lowest - span * 0.12);
  const yMax = highest + span * 0.12;

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const t0 = from.getTime();
  const t1 = Math.max(to.getTime(), t0 + 1);
  const x = (time: number) => PAD.left + ((time - t0) / (t1 - t0)) * plotW;
  const y = (value: number) => PAD.top + (1 - (value - yMin) / (yMax - yMin)) * plotH;

  const sorted = [...readings].sort(
    (a, b) => Date.parse(a.measuredAtUtc) - Date.parse(b.measuredAtUtc),
  );
  const line = sorted
    .map(
      (r, i) =>
        `${i === 0 ? 'M' : 'L'}${x(Date.parse(r.measuredAtUtc)).toFixed(1)},${y(r.displayValue).toFixed(1)}`,
    )
    .join(' ');
  const ticks = (narrow ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map(
    (f) => new Date(t0 + f * (t1 - t0)),
  );

  return (
    <div ref={containerRef} className="w-full">
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${W} ${H}`}
        width={W}
        height={H}
        className="block max-w-full"
      >
        <rect
          x={PAD.left}
          width={plotW}
          y={y(targetHigh)}
          height={Math.max(0, y(targetLow) - y(targetHigh))}
          fill={colors.successSurface}
        />
        {[targetLow, targetHigh].map((v) => (
          <g key={v}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(v)}
              y2={y(v)}
              stroke={colors.tealText}
              strokeDasharray="4 4"
              strokeWidth={1}
            />
            <text
              x={PAD.left - 6}
              y={y(v) + 4}
              textAnchor="end"
              fontSize={11}
              fill={colors.textMuted}
            >
              {formatValue(v)}
            </text>
          </g>
        ))}
        <line
          x1={PAD.left}
          x2={W - PAD.right}
          y1={H - PAD.bottom}
          y2={H - PAD.bottom}
          stroke={colors.border}
        />
        {ticks.map((tick, i) => (
          <text
            key={tick.getTime()}
            x={x(tick.getTime())}
            y={H - 8}
            fontSize={11}
            fill={colors.textMuted}
            textAnchor={i === 0 ? 'start' : i === ticks.length - 1 ? 'end' : 'middle'}
          >
            {formatTick(tick)}
          </text>
        ))}
        {sorted.length > 1 && (
          <path d={line} fill="none" stroke={colors.clinicalBlue} strokeWidth={1.5} opacity={0.6} />
        )}
        {sorted.map((r) => (
          <Marker
            key={r.id}
            x={x(Date.parse(r.measuredAtUtc))}
            y={y(r.displayValue)}
            status={r.rangeStatus}
          />
        ))}
      </svg>
    </div>
  );
}
