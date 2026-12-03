import { baseI18nOptions, resolveLanguage } from '@glucotrack/i18n';
import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

export const LANGUAGE_STORAGE_KEY = 'glucotrack.language';

/** Initializes i18next for the browser: stored choice, then browser language, then English. */
export function initI18n(language?: string) {
  const instance = i18next.createInstance();
  void instance
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      ...baseI18nOptions(language),
      lng: language ? resolveLanguage(language) : undefined,
      detection: {
        order: ['localStorage', 'navigator'],
        lookupLocalStorage: LANGUAGE_STORAGE_KEY,
        caches: ['localStorage'],
      },
      initAsync: false,
    });

  const syncDocument = (lng: string) => {
    document.documentElement.lang = resolveLanguage(lng);
  };
  syncDocument(instance.resolvedLanguage ?? instance.language);
  instance.on('languageChanged', syncDocument);
  return instance;
}
