import Storage from 'expo-sqlite/kv-store';

/**
 * Non-sensitive user preferences stored locally in SQLite. Secrets (tokens) must use
 * expo-secure-store instead, never this store.
 */
const LANGUAGE_KEY = 'glucotrack.language';

export const preferences = {
  getLanguage: (): string | null => Storage.getItemSync(LANGUAGE_KEY),
  setLanguage: (language: string): void => Storage.setItemSync(LANGUAGE_KEY, language),
};
