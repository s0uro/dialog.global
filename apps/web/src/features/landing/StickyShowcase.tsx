import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';

export interface ShowcaseStep<K extends string> {
  key: K;
  content: ReactNode;
}

interface StickyShowcaseProps<K extends string> {
  steps: ShowcaseStep<K>[];
  /** The large visual for the active step (desktop, pinned while the text scrolls past). */
  renderVisual: (active: K) => ReactNode;
  /** The visual for one step on small screens, shown inline under its text. */
  renderInlineVisual: (step: K) => ReactNode;
}

/**
 * Sticky storytelling: at 1024 px and wider the visual stays pinned while each step's text
 * scrolls past and the visual follows the step in the middle of the viewport. Steps are
 * tracked with one IntersectionObserver. Small screens get a simple stacked story instead.
 */
export function StickyShowcase<K extends string>({
  steps,
  renderVisual,
  renderInlineVisual,
}: StickyShowcaseProps<K>) {
  const [active, setActive] = useState<K>(steps[0]!.key);
  const refs = useRef(new Map<K, HTMLElement>());

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive((entry.target as HTMLElement).dataset.step as K);
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    refs.current.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-16">
      <div className="hidden lg:col-span-6 lg:block">
        <div className="sticky top-24 flex h-[calc(100dvh-8rem)] items-center justify-center">
          {renderVisual(active)}
        </div>
      </div>
      <ol className="lg:col-span-6">
        {steps.map((step, index) => (
          <li
            key={step.key}
            data-step={step.key}
            ref={(element) => {
              if (element) refs.current.set(step.key, element);
              else refs.current.delete(step.key);
            }}
            className={cn('flex flex-col justify-center gap-8 py-10 lg:min-h-[60dvh] lg:py-0')}
          >
            {/* The active step is marked by a bar and number colour, never by dimming text. */}
            <div
              className={cn(
                'flex gap-5 border-l-2 pl-5 transition-colors duration-500',
                step.key === active ? 'lg:border-navy' : 'border-transparent lg:border-border',
              )}
            >
              <span className="numeric mt-1 text-label text-clinical-blue-text">0{index + 1}</span>
              <div>{step.content}</div>
            </div>
            <div className="flex justify-center lg:hidden">{renderInlineVisual(step.key)}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}
