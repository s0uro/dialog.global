import type { CSSProperties, ElementType, ReactNode } from 'react';
import { cn } from '../../../lib/cn.ts';
import { useInView } from './useInView.ts';

export type RevealVariant = 'up' | 'fade' | 'scale' | 'clip';

interface ScrollRevealProps {
  children: ReactNode;
  variant?: RevealVariant;
  /** Stagger in milliseconds, so elements of one section arrive one after another. */
  delay?: number;
  as?: ElementType;
  className?: string;
}

/**
 * Reveals its content when it scrolls into view, animating only opacity, transform and
 * clip-path (no layout shift). With prefers-reduced-motion the content is simply shown.
 */
export function ScrollReveal({
  children,
  variant = 'up',
  delay = 0,
  as: Tag = 'div',
  className,
}: ScrollRevealProps) {
  const [ref, inView] = useInView<HTMLElement>();
  const style = { '--reveal-delay': `${delay}ms` } as CSSProperties;

  // A fully clipped element never counts as intersecting, so for the clip variant the
  // observed wrapper stays unclipped and the mask is applied to an inner element.
  if (variant === 'clip') {
    return (
      <Tag ref={ref} data-visible={inView || undefined} className={className}>
        <div data-reveal="clip" style={style} className="reveal">
          {children}
        </div>
      </Tag>
    );
  }

  return (
    <Tag
      ref={ref}
      data-reveal={variant}
      data-visible={inView || undefined}
      style={style}
      className={cn('reveal', className)}
    >
      {children}
    </Tag>
  );
}
