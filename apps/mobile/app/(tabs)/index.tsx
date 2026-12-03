import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';
import { Screen } from '../../src/components/Screen';
import { StatusMessage } from '../../src/components/StatusMessage';
import { ServiceStatus } from '../../src/features/system/ServiceStatus';
import { theme } from '../../src/theme/theme';

export default function HomeScreen() {
  const { t } = useTranslation(['common', 'landing']);
  return (
    <Screen>
      <Text style={styles.tagline}>{t('tagline')}</Text>
      <StatusMessage tone="info" title={t('landing:developmentNotice.title')}>
        <Text style={styles.text}>{t('landing:developmentNotice.body')}</Text>
      </StatusMessage>
      <ServiceStatus />
      <Text style={styles.disclaimer}>{t('medicalDisclaimer')}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tagline: { fontSize: theme.fontSize.xl, fontWeight: '700', color: theme.colors.navy },
  text: { color: theme.colors.text },
  disclaimer: { color: theme.colors.textMuted, fontSize: theme.fontSize.sm },
});
