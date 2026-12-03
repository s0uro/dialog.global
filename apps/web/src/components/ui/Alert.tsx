import type { ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';
import { CriticalIcon, InfoIcon, SuccessIcon, WarningIcon } from './icons.tsx';

export type AlertTone = 'info' | 'success' | 'warning' | 'critical';

interface AlertProps {
  tone?: AlertTone;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}

const toneStyles: Record<AlertTone, { container: string; icon: string; Icon: typeof InfoIcon }> = {
  info: {
    container: 'bg-info-surface border-clinical-blue',
    icon: 'text-clinical-blue-text',
    Icon: InfoIcon,
  },
  success: {
    container: 'bg-success-surface border-teal',
    icon: 'text-teal-text',
    Icon: SuccessIcon,
  },
  warning: {
    container: 'bg-warning-surface border-warning',
    icon: 'text-warning-text',
    Icon: WarningIcon,
  },
  critical: {
    container: 'bg-critical-surface border-critical',
    icon: 'text-critical-text',
    Icon: CriticalIcon,
  },
};

/**
 * A status message. Each tone has its own icon shape and the title states the status in words,
 * so the message is understandable without colour. Critical alerts interrupt screen readers
 * (role="alert"); others are announced politely (role="status").
 */
export function Alert({ tone = 'info', title, children, action }: AlertProps) {
  const { container, icon, Icon } = toneStyles[tone];
  return (
    <div
      role={tone === 'critical' ? 'alert' : 'status'}
      className={cn('flex gap-3 rounded-md border-l-4 p-4 text-text', container)}
    >
      <Icon className={cn('mt-0.5 shrink-0', icon)} />
      <div className="flex-1">
        <p className="font-semibold">{title}</p>
        {children && <div className="mt-1 text-sm">{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}
