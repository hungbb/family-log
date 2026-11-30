import type { LocaleTag } from '@/api/endpoints/auth';

/**
 * The interface languages and how they map to the tags the API stores.
 *
 * Kept apart from `./index.ts` on purpose: that module initializes the i18next singleton when it is
 * imported, and these mappings are plain functions a unit test should be able to reach without a
 * browser language detector coming along.
 */

/**
 * Vietnamese is the default and the reference locale (NFR-8): it is what the product is for, and
 * `en` is the translation, not the other way round.
 */
export const DEFAULT_LOCALE = 'vi';
export const SUPPORTED_LOCALES = ['vi', 'en'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

/** The supported locale an i18next language code belongs to — `vi` for anything unrecognised. */
export function toSupportedLocale(language: string | undefined): SupportedLocale {
  return SUPPORTED_LOCALES.find((locale) => language?.startsWith(locale)) ?? DEFAULT_LOCALE;
}

/** The tag the API stores for an interface language. */
export function toLocaleTag(language: string | undefined): LocaleTag {
  return toSupportedLocale(language) === 'en' ? 'en-US' : 'vi-VN';
}
