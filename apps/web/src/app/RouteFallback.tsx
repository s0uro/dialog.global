import { useTranslation } from 'react-i18next';
import { ErrorState, Spinner } from '../components/ui/index.ts';

/** Shown only while the first page's code loads; navigations keep the current page instead. */
export function RouteFallback() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background text-navy">
      <Spinner label={t('states.loading')} />
    </div>
  );
}

/**
 * Shown when a route fails to render or its code cannot be downloaded (e.g. offline, or an old
 * tab after a new deployment). Deliberately shows no error details: they could contain data.
 */
export function RouteError() {
  const { t } = useTranslation();
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6">
      <div className="w-full max-w-md">
        <ErrorState
          title={t('states.error')}
          description={t('states.pageError')}
          retryLabel={t('actions.retry')}
          onRetry={() => window.location.reload()}
        />
      </div>
    </main>
  );
}
