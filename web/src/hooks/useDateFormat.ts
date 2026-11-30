import { type ConfigType } from 'dayjs';
import { useTranslation } from 'react-i18next';

import { dateFormats, formatDate, formatDateTime, isDayFirst } from '@/lib/dates.ts';

/**
 * The date formatters for the current interface language (#79).
 *
 * A hook rather than a bare call so the component re-renders — and re-formats — when the language
 * is switched, the same way its translated strings do.
 */
export function useDateFormat() {
  const { i18n } = useTranslation();
  const { language } = i18n;

  return {
    dateFormat: dateFormats(language).date,
    dayFirst: isDayFirst(language),
    formatDate: (value: ConfigType) => formatDate(value, language),
    formatDateTime: (value: ConfigType) => formatDateTime(value, language),
  };
}
