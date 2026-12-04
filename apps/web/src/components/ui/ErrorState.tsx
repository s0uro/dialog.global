import type { ReactNode } from 'react';
import { Alert } from './Alert.tsx';
import { Button } from './Button.tsx';

interface ErrorStateProps {
  title: string;
  description?: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
}

/** A failed load: what happened, in words, plus a way to recover. */
export function ErrorState({ title, description, onRetry, retryLabel }: ErrorStateProps) {
  return (
    <Alert
      tone="critical"
      title={title}
      action={
        onRetry && retryLabel ? (
          <Button variant="secondary" onClick={onRetry}>
            {retryLabel}
          </Button>
        ) : undefined
      }
    >
      {description}
    </Alert>
  );
}
