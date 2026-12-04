import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../src/components/AppText';
import { EmptyState } from '../../src/components/EmptyState';
import { Screen } from '../../src/components/Screen';
import { StatusMessage } from '../../src/components/StatusMessage';
import { ServiceStatus } from '../../src/features/system/ServiceStatus';
import { theme } from '../../src/theme/theme';

export default function HomeScreen() {
  const { t } = useTranslation(['shell', 'common']);
  return (
    <Screen>
      <View style={styles.intro}>
        <AppText variant="h1">{t('mobile.home.title')}</AppText>
        <AppText variant="body" tone="muted">
          {t('mobile.home.intro')}
        </AppText>
      </View>
      <StatusMessage tone="info" title={t('mobile.home.signInTitle')}>
        <AppText variant="bodySm">{t('mobile.home.signInBody')}</AppText>
      </StatusMessage>
      <AppText variant="h2">{t('mobile.home.todayTitle')}</AppText>
      <EmptyState
        icon="calendar-outline"
        title={t('mobile.home.todayEmpty')}
        body={t('mobile.home.todayBody')}
      />
      <ServiceStatus />
      <AppText variant="caption" tone="muted">
        {t('common:medicalDisclaimer')}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({ intro: { gap: theme.spacing[2] } });
