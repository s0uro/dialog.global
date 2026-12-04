import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '../../lib/cn.ts';

export type MenuItem =
  | { id: string; label: string; icon?: ReactNode; to: string; tone?: 'default' | 'danger' }
  | {
      id: string;
      label: string;
      icon?: ReactNode;
      onSelect: () => void;
      tone?: 'default' | 'danger';
    };

interface DropdownMenuProps {
  /** Content of the trigger button. */
  trigger: ReactNode;
  /** Accessible name of the trigger (required when the trigger has no visible text). */
  label: string;
  items: MenuItem[];
  /** Optional non-interactive content shown above the items (e.g. signed-in user). */
  header?: ReactNode;
  align?: 'start' | 'end';
  triggerClassName?: string;
}

/** WAI-ARIA menu button: Enter/Space/↓ open, ↑/↓ move, Escape closes and returns focus. */
export function DropdownMenu({
  trigger,
  label,
  items,
  header,
  align = 'end',
  triggerClassName,
}: DropdownMenuProps) {
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);

  const close = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    itemRefs.current[0]?.focus();
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]);

  const onMenuKeyDown = (event: KeyboardEvent) => {
    const focusables = itemRefs.current.filter(Boolean) as HTMLElement[];
    const index = focusables.indexOf(document.activeElement as HTMLElement);
    const move = (to: number) => focusables[(to + focusables.length) % focusables.length]?.focus();
    if (event.key === 'ArrowDown') move(index + 1);
    else if (event.key === 'ArrowUp') move(index - 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(focusables.length - 1);
    else if (event.key === 'Escape') close();
    else if (event.key === 'Tab') setOpen(false);
    else return;
    event.preventDefault();
  };

  const itemClass = (tone: 'default' | 'danger' = 'default') =>
    cn(
      'flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-body outline-offset-[-2px]',
      tone === 'danger'
        ? 'text-critical-text hover:bg-critical-surface'
        : 'text-text hover:bg-navy-subtle',
    );

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={label}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div
          className={cn(
            'absolute top-full z-50 mt-2 w-64 rounded-lg border border-border bg-surface p-1.5 shadow-overlay',
            align === 'end' ? 'right-0' : 'left-0',
          )}
        >
          {header && <div className="border-b border-border px-3 pt-2 pb-3">{header}</div>}
          <ul
            id={menuId}
            role="menu"
            aria-label={label}
            onKeyDown={onMenuKeyDown}
            className={header ? 'pt-1.5' : ''}
          >
            {items.map((item, i) => (
              <li key={item.id} role="none">
                {'to' in item ? (
                  <Link
                    ref={(el) => {
                      itemRefs.current[i] = el;
                    }}
                    role="menuitem"
                    tabIndex={-1}
                    to={item.to}
                    onClick={() => close(false)}
                    className={itemClass(item.tone)}
                  >
                    {item.icon}
                    {item.label}
                  </Link>
                ) : (
                  <button
                    ref={(el) => {
                      itemRefs.current[i] = el;
                    }}
                    type="button"
                    role="menuitem"
                    tabIndex={-1}
                    onClick={() => {
                      close(false);
                      item.onSelect();
                    }}
                    className={itemClass(item.tone)}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
