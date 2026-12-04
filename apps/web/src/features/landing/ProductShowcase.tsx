import type { ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';
import { ExampleBadge } from './mockups/ExampleBadge.tsx';

/**
 * Window frame for a product illustration. Always carries the "Example data" badge; the
 * illustration inside is decorative and hidden from assistive technology, while the caption
 * (rendered by the caller) states that the values are examples.
 */
export function ProductShowcase({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'group/showcase overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_40px_80px_-32px_rgb(22_50_79/0.35),0_12px_24px_-12px_rgb(22_50_79/0.12)] transition-transform duration-700 ease-out hover:-translate-y-1',
        className,
      )}
    >
      <div className="flex items-center gap-3 border-b border-border bg-background/70 px-4 py-2.5">
        <div aria-hidden="true" className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-2.5 rounded-full bg-border-strong/50" />
          ))}
        </div>
        <span aria-hidden="true" className="mx-auto hidden text-caption text-text-muted sm:block">
          DIALOG
        </span>
        <ExampleBadge className="ml-auto sm:ml-0" />
      </div>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}
