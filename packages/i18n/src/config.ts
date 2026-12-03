import type { InitOptions } from 'i18next';
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '@glucotrack/shared-types';
import { defaultNamespace, namespaces, resources } from './resources.ts';

/** Shared i18next options. Apps add their own detector/React bindings on top. */
export function baseI18nOptions(language?: string): InitOptions {
  return {
    resources,
    lng: resolveLanguage(language),
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: [...SUPPORTED_LANGUAGES],
    nonExplicitSupportedLngs: true,
    ns: namespaces,
    defaultNS: defaultNamespace,
    interpolation: { escapeValue: false },
    returnNull: false,
  };
}

/** Maps any BCP 47 tag (e.g. `el-GR`, `en-US`) to a supported language, defaulting to English. */
export function resolveLanguage(tag: string | undefined | null): SupportedLanguage {
  const base = tag?.toLowerCase().split(/[-_]/)[0];
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(base ?? '')
    ? (base as SupportedLanguage)
    : DEFAULT_LANGUAGE;
}
