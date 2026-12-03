import type { ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';
import { ClockIcon, InfoIcon, SuccessIcon } from './icons.tsx';

export type BadgeTone = 'success' | 'info' | 'neutral';

const tones: Record<BadgeTone, { className: string; Icon: typeof InfoIcon }> = {
  success: { className: 'bg-success-surface text-teal-text', Icon: SuccessIcon },
  info: { className: 'bg-info-surface text-clinical-blue-text', Icon: ClockIcon },
  neutral: { className: 'bg-background text-text-muted border border-border', Icon: InfoIcon },
};

/** A short status label with an icon; the text always states the status. */
export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  const { className, Icon } = tones[tone];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        className,
      )}
    >
      <Icon width={14} height={14} />
      {children}
    </span>
  );
}
