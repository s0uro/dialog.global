import { colors } from '@glucotrack/design-tokens';
import { exampleDay, exampleWeek, isInRange, TARGET } from './exampleData.ts';

const W = 640;
const H = 240;
const PAD = { top: 12, right: 12, bottom: 28, left: 36 };
const MIN = 40;
const MAX = 240;

/** Smooth curve through the points (Catmull-Rom converted to cubic Béziers). */
export function smoothPath(points: [number, number][]) {
  if (points.length < 2) return '';
  let d = `M${points[0]![0]},${points[0]![1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]!.toFixed(1)},${c1[1]!.toFixed(1)} ${c2[0]!.toFixed(1)},${c2[1]!.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

interface GlucoseChartProps {
  mode?: 'day' | 'week';
  weekdays?: string[];
  /** Compact charts (inside small mockups) drop axis labels. */
  compact?: boolean;
  className?: string;
}

/**
 * Illustrative glucose chart with EXAMPLE data. It is decorative (aria-hidden); the surrounding
 * section provides the text description and the "Example data" label. Readings outside the
 * target range use a different marker shape, not only a different colour.
 */
export function GlucoseChart({
  mode = 'day',
  weekdays = [],
  compact = false,
  className,
}: GlucoseChartProps) {
  const left = compact ? 4 : PAD.left;
  const bottom = compact ? 6 : PAD.bottom;
  const plotW = W - left - PAD.right;
  const xDay = (hour: number) => left + ((hour - 6) / 18) * plotW;
  const xWeek = (i: number) => left + (i / (exampleWeek.length - 1)) * plotW;
  const y = (v: number) => PAD.top + (1 - (v - MIN) / (MAX - MIN)) * (H - PAD.top - bottom);

  const dayPoints = exampleDay.map((r) => [xDay(r.hour), y(r.value)] as [number, number]);
  const weekAvg = exampleWeek.map((d, i) => [xWeek(i), y(d.average)] as [number, number]);
  const band =
    exampleWeek.map((d, i) => `${i === 0 ? 'M' : 'L'}${xWeek(i)},${y(d.high)}`).join(' ') +
    ' ' +
    [...exampleWeek]
      .map((d, i) => [xWeek(i), y(d.low)] as const)
      .reverse()
      .map(([x, yy]) => `L${x},${yy}`)
      .join(' ') +
    ' Z';
  const line = mode === 'day' ? smoothPath(dayPoints) : smoothPath(weekAvg);
  const area = `${line} L${(mode === 'day' ? dayPoints : weekAvg).at(-1)![0]},${H - bottom} L${left},${H - bottom} Z`;
  const gradientId = `glucose-area-${mode}-${compact ? 'c' : 'f'}`;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${W} ${H}`}
      // Compact charts stretch to fill their slot; strokes keep their width (non-scaling).
      preserveAspectRatio={compact ? 'none' : undefined}
      className={className ?? 'h-auto w-full'}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={colors.clinicalBlue} stopOpacity="0.18" />
          <stop offset="100%" stopColor={colors.clinicalBlue} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Target range */}
      <rect
        x={left}
        y={y(TARGET.high)}
        width={plotW}
        height={y(TARGET.low) - y(TARGET.high)}
        fill={colors.teal}
        opacity={0.08}
      />
      {[TARGET.high, TARGET.low].map((v) => (
        <line
          key={v}
          x1={left}
          x2={W - PAD.right}
          y1={y(v)}
          y2={y(v)}
          stroke={colors.teal}
          strokeOpacity={0.6}
          strokeDasharray="4 5"
          vectorEffect={compact ? 'non-scaling-stroke' : undefined}
        />
      ))}

      {!compact && (
        <g fontSize="11" fill={colors.textMuted} fontFamily="inherit">
          {[TARGET.low, TARGET.high].map((v) => (
            <text key={v} x={left - 8} y={y(v) + 4} textAnchor="end">
              {v}
            </text>
          ))}
          {mode === 'day'
            ? [6, 10, 14, 18, 22].map((h) => (
                <text key={h} x={xDay(h)} y={H - 8} textAnchor="middle">
                  {String(h).padStart(2, '0')}:00
                </text>
              ))
            : weekdays.map((d, i) => (
                <text key={d} x={xWeek(i)} y={H - 8} textAnchor="middle">
                  {d}
                </text>
              ))}
        </g>
      )}

      {mode === 'week' && <path d={band} fill={colors.clinicalBlue} opacity={0.1} />}
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        pathLength={1}
        className="draw-path"
        fill="none"
        stroke={colors.clinicalBlue}
        strokeWidth={2.5}
        vectorEffect={compact ? 'non-scaling-stroke' : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {mode === 'day' &&
        !compact &&
        exampleDay
          .filter((r) => r.source === 'manual')
          .map((r) => {
            const cx = xDay(r.hour);
            const cy = y(r.value);
            return isInRange(r.value) ? (
              <circle
                key={r.hour}
                cx={cx}
                cy={cy}
                r={4.5}
                fill={colors.surface}
                stroke={colors.navy}
                strokeWidth={2}
              />
            ) : (
              // Above range: a triangle marker, so the status never relies on colour alone.
              <path
                key={r.hour}
                d={`M${cx},${cy - 6} L${cx + 6},${cy + 4.5} L${cx - 6},${cy + 4.5} Z`}
                fill={colors.warning}
                stroke={colors.surface}
                strokeWidth={1.5}
              />
            );
          })}
      {mode === 'week' &&
        weekAvg.map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={4}
            fill={colors.surface}
            stroke={colors.navy}
            strokeWidth={2}
          />
        ))}
    </svg>
  );
}
