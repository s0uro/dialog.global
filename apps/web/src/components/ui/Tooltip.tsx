import { useEffect, useId, useState, type ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';

interface TriggerProps {
  'aria-describedby': string;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onFocus: () => void;
  onBlur: () => void;
}

interface TooltipProps {
  content: ReactNode;
  /** Renders the trigger with the props it needs. The trigger must be focusable. */
  children: (props: TriggerProps) => ReactNode;
  side?: 'top' | 'right';
  /** Supplementary only: never put essential information in a tooltip alone. */
  disabled?: boolean;
}

/**
 * Hover/focus tooltip (WCAG 1.4.13: dismissible with Escape, stays while hovered, persistent
 * while focused). Content is linked with aria-describedby.
 */
export function Tooltip({ content, children, side = 'top', disabled = false }: TooltipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <span className="relative inline-flex" onMouseLeave={() => setOpen(false)}>
      {children({
        'aria-describedby': id,
        onMouseEnter: () => setOpen(true),
        onMouseLeave: () => undefined,
        onFocus: () => setOpen(true),
        onBlur: () => setOpen(false),
      })}
      <span
        id={id}
        role="tooltip"
        hidden={disabled || !open}
        className={cn(
          'pointer-events-none absolute z-50 w-max max-w-60 rounded-md bg-navy px-2.5 py-1.5 text-caption text-on-primary shadow-overlay',
          side === 'top'
            ? 'bottom-full left-1/2 mb-2 -translate-x-1/2'
            : 'left-full top-1/2 ml-2 -translate-y-1/2',
        )}
      >
        {content}
      </span>
    </span>
  );
}
