import { SUPPORTED_LANGUAGES } from '@glucotrack/shared-types';
import { resolveLanguage } from '@glucotrack/i18n';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';
import { Screen } from '../../src/components/Screen';
import { theme } from '../../src/theme/theme';

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const current = resolveLanguage(i18n.resolvedLanguage);
  return (
    <Screen>
      <Card title={t('language.label')}>
        <View accessibilityRole="radiogroup" style={styles.row}>
          {SUPPORTED_LANGUAGES.map((lng) => (
            <Button
              key={lng}
              label={t(`language.${lng}`)}
              variant={lng === current ? 'primary' : 'secondary'}
              selected={lng === current}
              onPress={() => void i18n.changeLanguage(lng)}
            />
          ))}
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: theme.spacing[2] } });
