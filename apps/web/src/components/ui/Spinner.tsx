import { cn } from '../../lib/cn.ts';

interface SpinnerProps {
  /** Screen-reader text. When omitted the spinner is decorative. */
  label?: string | undefined;
  size?: 'sm' | 'md';
}

export function Spinner({ label, size = 'md' }: SpinnerProps) {
  return (
    <span role={label ? 'status' : undefined} className="inline-flex items-center">
      <span
        aria-hidden="true"
        className={cn(
          'inline-block animate-spin rounded-full border-2 border-current border-r-transparent',
          size === 'sm' ? 'size-4' : 'size-6',
        )}
      />
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}
