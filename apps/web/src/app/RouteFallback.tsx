import { useTranslation } from 'react-i18next';
import { Spinner } from '../components/ui/index.ts';

/** Shown only while the first page's code loads; navigations keep the current page instead. */
export function RouteFallback() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background text-navy">
      <Spinner label={t('states.loading')} />
    </div>
  );
}
