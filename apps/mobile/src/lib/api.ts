import { createApiClient } from '@glucotrack/api-client';

let currentLanguage = 'en';

/** Called by the i18n layer so API requests carry the user's language. */
export function setApiLanguage(language: string) {
  currentLanguage = language;
}

export const api = createApiClient({
  baseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? '',
  getLanguage: () => currentLanguage,
});
