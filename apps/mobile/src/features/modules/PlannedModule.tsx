import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../components/AppText';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { PhaseBadge } from '../../components/PhaseBadge';
import { Screen } from '../../components/Screen';
import { theme } from '../../theme/theme';

type ModuleId = 'glucose' | 'nutrition';

const icons = { glucose: 'water-outline', nutrition: 'restaurant-outline' } as const;

/**
 * Honest screen for a module that is not built yet: what it will do and when, with no data,
 * no inputs and no buttons that pretend to work.
 */
export function PlannedModule({ module }: { module: ModuleId }) {
  const { t } = useTranslation('shell');
  const features = t(`modules.${module}.features`, { returnObjects: true }) as string[];
  return (
    <Screen>
      <View style={styles.header}>
        <PhaseBadge label={t('phase.phase3')} />
        <AppText variant="body" tone="muted">
          {t(`modules.${module}.description`)}
        </AppText>
      </View>
      <EmptyState
        icon={icons[module]}
        title={t('module.notYet')}
        body={t('module.nothingRecorded')}
      />
      <Card title={t('module.willInclude')}>
        {features.map((feature) => (
          <View key={feature} style={styles.feature}>
            <AppText variant="bodySm" accessibilityElementsHidden importantForAccessibility="no">
              •
            </AppText>
            <AppText variant="bodySm" style={styles.featureText}>
              {feature}
            </AppText>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: theme.spacing[2] },
  feature: { flexDirection: 'row', gap: theme.spacing[2] },
  featureText: { flex: 1 },
});
