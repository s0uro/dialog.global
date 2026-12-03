import { formatDateTime } from '@glucotrack/i18n';
import { useTranslation } from 'react-i18next';
import { Alert, Button, Card, Spinner } from '../../components/ui/index.ts';
import { useSystemInfo } from './useSystemInfo.ts';

/** Live connectivity check against GET /api/v1/system/info. Shows real data only. */
export function ServiceStatus() {
  const { t, i18n } = useTranslation('status');
  const { data, isPending, isError, refetch, isFetching } = useSystemInfo();
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <Card title={t('title')}>
      {isPending && (
        <p className="flex items-center gap-2 text-text-muted">
          <Spinner size="sm" />
          {t('checking')}
        </p>
      )}
      {isError && (
        <Alert
          tone="warning"
          title={t('offline')}
          action={
            <Button
              variant="secondary"
              onClick={() => void refetch()}
              loading={isFetching}
              loadingLabel={t('checking')}
            >
              {t('common:actions.retry')}
            </Button>
          }
        />
      )}
      {data && (
        <Alert tone="success" title={t('online')}>
          <p className="numeric">
            {t('details', { apiVersion: data.apiVersion, version: data.version })}
          </p>
          <p className="numeric">
            {t('serverTime', {
              time: formatDateTime(data.serverTimeUtc, i18n.resolvedLanguage ?? 'en', timeZone),
            })}
          </p>
        </Alert>
      )}
    </Card>
  );
}
