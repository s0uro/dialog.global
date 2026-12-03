import { SUPPORTED_LANGUAGES } from '@glucotrack/shared-types';
import { resolveLanguage } from '@glucotrack/i18n';
import { useTranslation } from 'react-i18next';
import { SelectField } from './ui/SelectField.tsx';

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  return (
    <SelectField
      label={t('language.label')}
      hideLabel
      value={resolveLanguage(i18n.resolvedLanguage)}
      onChange={(event) => void i18n.changeLanguage(event.target.value)}
      // Language names are shown in their own language so users can always find theirs.
      options={SUPPORTED_LANGUAGES.map((lng) => ({ value: lng, label: t(`language.${lng}`) }))}
    />
  );
}
