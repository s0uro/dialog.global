import { useTranslation } from 'react-i18next';
import { Screen } from './Screen';
import { StatusMessage } from './StatusMessage';
import { Text } from 'react-native';
import { theme } from '../theme/theme';

/** Honest placeholder for tabs whose feature is not implemented yet. Shows no data. */
export function ComingSoon() {
  const { t } = useTranslation('navigation');
  return (
    <Screen>
      <StatusMessage tone="info" title={t('comingSoon.title')}>
        <Text style={{ color: theme.colors.text }}>{t('comingSoon.body')}</Text>
      </StatusMessage>
    </Screen>
  );
}
