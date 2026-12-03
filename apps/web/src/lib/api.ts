import { createApiClient } from '@glucotrack/api-client';

/** The single API client for the web app. Same-origin unless VITE_API_BASE_URL is set. */
export const api = createApiClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
  // <html lang> is kept in sync with the active i18n language (see i18n/i18n.ts).
  getLanguage: () => document.documentElement.lang || 'en',
});
