import type { HTMLAttributes, ReactNode } from 'react';
import { useId } from 'react';
import { cn } from '../../lib/cn.ts';

interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  /** Heading level for the title, to keep the page outline correct. */
  headingLevel?: 2 | 3;
  children: ReactNode;
}

export function Card({ title, headingLevel = 2, className, children, ...rest }: CardProps) {
  const headingId = useId();
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={cn('rounded-lg border border-border bg-surface p-5 shadow-card', className)}
      {...rest}
    >
      {title && (
        <Heading id={headingId} className="mb-3 text-lg font-semibold text-navy">
          {title}
        </Heading>
      )}
      {children}
    </section>
  );
}
