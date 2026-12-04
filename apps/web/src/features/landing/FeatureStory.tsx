import type { ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';
import { ScrollReveal } from './motion/ScrollReveal.tsx';

interface SectionHeadingProps {
  id: string;
  eyebrow: ReactNode;
  title: string;
  body?: ReactNode;
  tone?: 'light' | 'dark';
  align?: 'left' | 'center';
  className?: string;
}

/** Eyebrow, large editorial heading and lead paragraph, revealed in sequence. */
export function SectionHeading({
  id,
  eyebrow,
  title,
  body,
  tone = 'light',
  align = 'left',
  className,
}: SectionHeadingProps) {
  const dark = tone === 'dark';
  return (
    <div className={cn(align === 'center' && 'mx-auto max-w-3xl text-center', className)}>
      <ScrollReveal>
        <p
          className={cn(
            'text-label tracking-wide uppercase',
            dark ? 'text-white/80' : 'text-teal-text',
          )}
        >
          {eyebrow}
        </p>
      </ScrollReveal>
      <ScrollReveal delay={80}>
        <h2
          id={id}
          className={cn(
            'mt-4 text-[clamp(2rem,4.4vw,3.25rem)] font-bold leading-[1.06] tracking-[-0.03em]',
            dark ? 'text-white' : 'text-navy',
          )}
        >
          {title}
        </h2>
      </ScrollReveal>
      {body && (
        <ScrollReveal delay={160}>
          <p
            className={cn(
              'mt-5 text-lg leading-relaxed',
              dark ? 'text-white/85' : 'text-text-muted',
            )}
          >
            {body}
          </p>
        </ScrollReveal>
      )}
    </div>
  );
}

interface FeatureStoryProps {
  text: ReactNode;
  visual: ReactNode;
  /** Visual on the left at large widths. */
  reverse?: boolean;
  className?: string;
}

/** Editorial split layout: concise text on one side, a large product visual on the other. */
export function FeatureStory({ text, visual, reverse = false, className }: FeatureStoryProps) {
  return (
    <div className={cn('grid items-center gap-14 lg:grid-cols-12 lg:gap-16', className)}>
      <div className={cn('lg:col-span-5', reverse && 'lg:order-2')}>{text}</div>
      <ScrollReveal
        variant="scale"
        delay={150}
        className={cn('flex justify-center lg:col-span-7', reverse && 'lg:order-1')}
      >
        {visual}
      </ScrollReveal>
    </div>
  );
}
