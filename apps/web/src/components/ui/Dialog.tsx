import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn.ts';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** `modal` is centred; `drawer` slides from the start edge (navigation on small screens). */
  variant?: 'modal' | 'drawer';
  /** Hide the visible title (it remains the accessible name). */
  hideTitle?: boolean;
  className?: string;
}

/**
 * Built on the native <dialog> element: the browser provides the focus trap, the inert
 * background, Escape to close and restoring focus to the trigger.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  variant = 'modal',
  hideTitle = false,
  className,
}: DialogProps) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // React's autoFocus runs before showModal, so the browser would move focus to the first
      // focusable element. An element marked data-autofocus is focused once the dialog is open.
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // Clicking the backdrop (the dialog element itself, outside its content) closes it.
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={cn(
        'bg-surface p-0 text-text shadow-overlay backdrop:bg-navy/40',
        variant === 'modal'
          ? 'm-auto w-[min(32rem,calc(100vw-2rem))] rounded-lg'
          : 'm-0 h-dvh max-h-dvh w-[min(20rem,85vw)] max-w-none',
        className,
      )}
    >
      {open && (
        <div className="flex h-full flex-col">
          <div
            className={cn(
              'flex items-start gap-3 p-5',
              hideTitle ? 'justify-end pb-0' : 'border-b border-border',
            )}
          >
            <div className={cn('flex-1', hideTitle && 'sr-only')}>
              <h2 id={titleId} className="text-h2 text-navy">
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className="mt-1 text-body-sm text-text-secondary">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('actions.close')}
              className="-m-2 inline-flex size-11 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-background hover:text-navy"
            >
              <X aria-hidden="true" size={20} />
            </button>
          </div>
          {children && <div className="flex-1 overflow-y-auto p-5">{children}</div>}
          {footer && (
            <div className="flex flex-wrap justify-end gap-2 border-t border-border p-4">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
