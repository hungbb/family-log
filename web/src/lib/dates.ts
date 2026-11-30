import dayjs, { type ConfigType } from 'dayjs';

/**
 * How dates read in each interface language (#79) — the one place the formats are written down.
 *
 * Vietnamese writes a date day first: 30/11/2026, never 2026-11-30. English keeps the ISO form the
 * screens have always shown. Every displayed timestamp, and the AntD `DatePicker`, goes through
 * here rather than spelling out a format of its own, so the two languages cannot drift screen by
 * screen again.
 */
interface DateFormats {
  date: string;
  dateTime: string;
}

const FORMATS: Record<'vi' | 'en', DateFormats> = {
  vi: { date: 'DD/MM/YYYY', dateTime: 'DD/MM/YYYY HH:mm' },
  en: { date: 'YYYY-MM-DD', dateTime: 'YYYY-MM-DD HH:mm' },
};

/** `vi-VN`, `en-GB` and the like resolve to their base language; anything else is Vietnamese. */
export function dateFormats(language: string): DateFormats {
  return language.startsWith('en') ? FORMATS.en : FORMATS.vi;
}

/** True when dates are written day first, which is also the order the date fields are entered in. */
export function isDayFirst(language: string): boolean {
  return dateFormats(language) === FORMATS.vi;
}

export function formatDate(value: ConfigType, language: string): string {
  return dayjs(value).format(dateFormats(language).date);
}

export function formatDateTime(value: ConfigType, language: string): string {
  return dayjs(value).format(dateFormats(language).dateTime);
}
