import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}

/** Shown when there is no data yet. Never replaced by sample or invented data. */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-border-strong bg-surface p-8 text-center">
      <p className="text-lg font-semibold text-navy">{title}</p>
      {description && <p className="mt-2 max-w-prose text-text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
