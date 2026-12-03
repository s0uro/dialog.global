import { baseI18nOptions, resolveLanguage } from '@glucotrack/i18n';
import { getLocales } from 'expo-localization';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { preferences } from '../lib/preferences';

/** Language priority: saved choice, then device language, then English. */
export function initI18n() {
  const instance = i18next.createInstance();
  const language = resolveLanguage(preferences.getLanguage() ?? getLocales()[0]?.languageTag);
  void instance.use(initReactI18next).init({ ...baseI18nOptions(language), initAsync: false });
  instance.on('languageChanged', (lng) => preferences.setLanguage(resolveLanguage(lng)));
  return instance;
}
