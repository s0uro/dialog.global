// In-memory replacement for the SQLite key-value store used for preferences.
jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItemSync: (key: string) => store.get(key) ?? null,
      setItemSync: (key: string, value: string) => void store.set(key, value),
      removeItemSync: (key: string) => void store.delete(key),
      clear: () => store.clear(),
    },
  };
});

jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageTag: 'en-US', languageCode: 'en' }],
  getCalendars: () => [{ timeZone: 'Europe/Athens' }],
}));
