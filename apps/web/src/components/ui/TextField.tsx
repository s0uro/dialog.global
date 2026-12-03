import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  hint?: string;
  /** Localized error message; marks the field invalid and links the message to the input. */
  error?: string | undefined;
  /** Optional unit shown after the input (e.g. mg/dL). */
  suffix?: string;
  /** Optional control rendered inside the field's row, after the input (e.g. show password). */
  endAdornment?: ReactNode;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hint, error, suffix, endAdornment, className, required, ...rest },
  ref,
) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label htmlFor={id} className="font-medium text-text">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {hint && (
        <p id={hintId} className="text-sm text-text-muted">
          {hint}
        </p>
      )}
      <div className="flex items-center gap-2">
        <input
          ref={ref}
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'min-h-11 w-full rounded-md border bg-surface px-3 py-2 text-text numeric',
            error ? 'border-critical' : 'border-border-strong',
          )}
          {...rest}
        />
        {suffix && <span className="text-text-muted">{suffix}</span>}
        {endAdornment}
      </div>
      {error && (
        <p id={errorId} className="flex items-center gap-1 text-sm font-medium text-critical-text">
          <span aria-hidden="true">⚠</span>
          {error}
        </p>
      )}
    </div>
  );
});
