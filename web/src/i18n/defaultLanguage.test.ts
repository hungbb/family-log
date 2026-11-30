import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toLocaleTag, toSupportedLocale } from './locale';

const STORAGE_KEY = 'giaky.locale';

/** A `localStorage` stand-in; the suite runs in plain Node (ADR 0005). */
function memoryStorage(initial: Record<string, string> = {}): Storage {
  const values = new Map(Object.entries(initial));
  return {
    get length() {
      return values.size;
    },
    clear: () => {
      values.clear();
    },
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => void values.delete(key),
    setItem: (key, value) => void values.set(key, value),
  };
}

/**
 * Loads the application's i18n module as a fresh browser would, with an English-language browser.
 *
 * The module initializes its singleton on import, so each case resets the module registry and
 * imports it again against the storage it was given.
 */
async function bootI18n(storage: Storage) {
  vi.stubGlobal('window', { localStorage: storage });
  vi.stubGlobal('navigator', { language: 'en-US', languages: ['en-US', 'en'] });
  vi.resetModules();
  const { default: i18n } = await import('./index');
  return i18n;
}

describe('the interface language on first load (#78)', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is Vietnamese for a visitor with nothing saved, whatever the browser language', async () => {
    const i18n = await bootI18n(memoryStorage());

    expect(toSupportedLocale(i18n.language)).toBe('vi');
  });

  it('is English once the person has chosen it', async () => {
    const i18n = await bootI18n(memoryStorage({ [STORAGE_KEY]: 'en' }));

    expect(i18n.language).toBe('en');
  });
});

describe('locale mapping', () => {
  it('maps interface languages and API tags onto the supported locales', () => {
    expect(toSupportedLocale('en')).toBe('en');
    expect(toSupportedLocale('en-US')).toBe('en');
    expect(toSupportedLocale('vi-VN')).toBe('vi');
    expect(toSupportedLocale('fr')).toBe('vi');
    expect(toSupportedLocale(undefined)).toBe('vi');
  });

  it('stores Vietnamese unless English was chosen', () => {
    expect(toLocaleTag('en')).toBe('en-US');
    expect(toLocaleTag('vi')).toBe('vi-VN');
    expect(toLocaleTag('cimode')).toBe('vi-VN');
  });
});
