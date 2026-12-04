import { SUPPORTED_LANGUAGES } from '@glucotrack/shared-types';
import { resolveLanguage } from '@glucotrack/i18n';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../src/components/AppText';
import { Button } from '../../src/components/Button';
import { ListRow } from '../../src/components/ListRow';
import { PhaseBadge } from '../../src/components/PhaseBadge';
import { Screen } from '../../src/components/Screen';
import { Section } from '../../src/components/Section';
import { theme } from '../../src/theme/theme';

export default function ProfileScreen() {
  const { t, i18n } = useTranslation(['shell', 'common']);
  const current = resolveLanguage(i18n.resolvedLanguage);
  const planned = (phase: string) => <PhaseBadge label={t(`phase.${phase}`)} />;
  return (
    <Screen>
      <Section title={t('mobile.profile.account')}>
        <ListRow
          icon="log-in-outline"
          label={t('mobile.profile.signIn')}
          trailing={planned('phase2')}
          last
        />
      </Section>

      <Section title={t('mobile.profile.preferences')}>
        <View style={styles.language}>
          <AppText variant="label">{t('common:language.label')}</AppText>
          <View accessibilityRole="radiogroup" style={styles.languageOptions}>
            {SUPPORTED_LANGUAGES.map((lng) => (
              <Button
                key={lng}
                label={t(`common:language.${lng}`)}
                variant={lng === current ? 'primary' : 'secondary'}
                selected={lng === current}
                onPress={() => void i18n.changeLanguage(lng)}
              />
            ))}
          </View>
        </View>
        <ListRow
          icon="speedometer-outline"
          label={t('mobile.profile.units')}
          trailing={planned('phase2')}
        />
        <ListRow
          icon="person-circle-outline"
          label={t('mobile.profile.diabetesProfile')}
          trailing={planned('phase2')}
        />
        <ListRow
          icon="notifications-outline"
          label={t('mobile.profile.reminders')}
          trailing={planned('phase4')}
          last
        />
      </Section>

      <Section title={t('mobile.profile.about')}>
        <View style={styles.about}>
          <AppText variant="bodySm" tone="secondary">
            {t('common:medicalDisclaimer')}
          </AppText>
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  language: {
    gap: theme.spacing[2],
    padding: theme.spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  languageOptions: { flexDirection: 'row', gap: theme.spacing[2], flexWrap: 'wrap' },
  about: { padding: theme.spacing[4] },
});
