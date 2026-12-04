import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { useScrollProgress } from '../motion/useScrollProgress.ts';

const areas = ['glucose', 'nutrition', 'insulin', 'medication', 'activity', 'insights'];

/**
 * Decorative interlude between the hero and the product introduction: two oversized rows of
 * the areas DIALOG brings together, sliding in opposite directions with the scroll. Hidden
 * from assistive technology (the same names are listed in the next section).
 */
export function Ribbon() {
  const { t } = useTranslation('landing');
  const ref = useScrollProgress<HTMLDivElement>({ start: 1, end: -0.6 });
  const names = areas.map((key) => t(`intro.items.${key}.name`));
  // The second row starts half-way through the list, so the rows never align word for word.
  const rows = [
    [...names, ...names],
    [...names.slice(3), ...names, ...names.slice(0, 3)],
  ];

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="overflow-x-clip bg-surface pt-20 pb-4 select-none sm:pt-28"
    >
      {rows.map((row, line) => (
        <div
          key={line}
          className="scroll-ribbon flex w-max gap-[0.35em] text-[clamp(3rem,10vw,8.5rem)] leading-[1.05] font-bold tracking-[-0.045em] whitespace-nowrap"
          style={line === 1 ? ({ '--ribbon-shift': '30%' } as CSSProperties) : undefined}
        >
          {row.map((name, index) => (
            <span key={index} className={(index + line) % 2 === 0 ? 'text-navy' : 'text-outline'}>
              {name}
              <span className="mx-[0.25em] text-teal">·</span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
