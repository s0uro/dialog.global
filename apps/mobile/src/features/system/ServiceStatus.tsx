import { formatDateTime } from '@glucotrack/i18n';
import { useQuery } from '@tanstack/react-query';
import { getCalendars } from 'expo-localization';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { StatusMessage } from '../../components/StatusMessage';
import { api } from '../../lib/api';
import { theme } from '../../theme/theme';

/** Live connectivity check against GET /api/v1/system/info. */
export function ServiceStatus() {
  const { t, i18n } = useTranslation('status');
  const { data, isPending, isError, refetch, isFetching } = useQuery({
    queryKey: ['system', 'info'],
    queryFn: ({ signal }) => api.system.getInfo(signal),
  });
  const timeZone = getCalendars()[0]?.timeZone ?? 'UTC';

  return (
    <Card title={t('title')}>
      {isPending ? (
        <View style={styles.row}>
          <ActivityIndicator color={theme.colors.clinicalBlue} />
          <Text style={styles.muted}>{t('checking')}</Text>
        </View>
      ) : null}
      {isError ? (
        <>
          <StatusMessage tone="warning" title={t('offline')} />
          <Button
            variant="secondary"
            label={t('common:actions.retry')}
            disabled={isFetching}
            onPress={() => void refetch()}
          />
        </>
      ) : null}
      {data ? (
        <StatusMessage tone="success" title={t('online')}>
          <Text style={[styles.text, theme.numeric]}>
            {t('details', { apiVersion: data.apiVersion, version: data.version })}
          </Text>
          <Text style={[styles.text, theme.numeric]}>
            {t('serverTime', {
              time: formatDateTime(data.serverTimeUtc, i18n.resolvedLanguage ?? 'en', timeZone),
            })}
          </Text>
        </StatusMessage>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: theme.spacing[2], alignItems: 'center' },
  muted: { color: theme.colors.textMuted },
  text: { color: theme.colors.text },
});
