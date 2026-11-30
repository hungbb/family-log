import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_LOCALE, SUPPORTED_LOCALES, toSupportedLocale } from './locale';
import en from './locales/en/common.json';
import vi from './locales/vi/common.json';

export { DEFAULT_LOCALE, SUPPORTED_LOCALES, type SupportedLocale } from './locale';

/*
 * `vi` is the default (NFR-8) and therefore also the fallback: an untranslated key should surface
 * Vietnamese, never an English string in a Vietnamese interface.
 */

export const resources = {
  vi: { common: vi },
  en: { common: en },
} as const;

/**
 * Keeps `<html lang>` on the interface language (#74).
 *
 * `index.html` ships `lang="vi"` and nothing changed it, so an English interface was announced as
 * Vietnamese: screen readers read it with Vietnamese pronunciation, and mobile browsers offered to
 * translate it "from Vietnamese". Registered before `init`, which emits the first `languageChanged`.
 */
i18n.on('languageChanged', (language) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = toSupportedLocale(language);
  }
});

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: [...SUPPORTED_LOCALES],
    defaultNS: 'common',
    ns: ['common'],
    /*
     * Only a choice the person made picks the language (#78): a language switch or the profile
     * page saves it here, and signing in applies the account's (see `useAccountLocale`). The
     * browser's language is not consulted — a relative abroad on an English phone is exactly who
     * should still land in Vietnamese. With nothing saved, i18next falls back to `vi`.
     */
    detection: {
      order: ['localStorage'],
      lookupLocalStorage: 'giaky.locale',
      caches: ['localStorage'],
    },
    interpolation: {
      // React escapes for us; doing it twice mangles Vietnamese punctuation and any HTML entity.
      escapeValue: false,
    },
    returnNull: false,
  });

export default i18n;
