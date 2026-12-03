import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';
import { Spinner } from './Spinner.tsx';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** Shows a spinner, disables the button and announces the busy state. */
  loading?: boolean;
  /** Accessible text announced while loading. */
  loadingLabel?: string;
  children: ReactNode;
}

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-navy text-on-primary hover:bg-navy-hover',
  secondary: 'bg-surface text-navy border border-border-strong hover:bg-background',
  danger: 'bg-critical text-on-primary hover:brightness-95',
  ghost: 'bg-transparent text-clinical-blue-text hover:bg-info-surface',
};

export function Button({
  variant = 'primary',
  loading = false,
  loadingLabel,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-4 py-2',
        'text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {loading && <Spinner size="sm" label={loadingLabel} />}
      {children}
    </button>
  );
}
