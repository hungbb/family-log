import { describe, expect, it } from 'vitest';

import { dateFormats, formatDate, formatDateTime, isDayFirst } from './dates';

// A local time with no zone, so the assertions hold in whatever zone the test runs in.
const MOMENT = '2026-11-30T08:05:00';

describe('formatDate', () => {
  it('writes the day first in Vietnamese', () => {
    expect(formatDate(MOMENT, 'vi')).toBe('30/11/2026');
  });

  it('keeps the ISO form in English', () => {
    expect(formatDate(MOMENT, 'en')).toBe('2026-11-30');
  });
});

describe('formatDateTime', () => {
  it('adds a 24-hour time after the date', () => {
    expect(formatDateTime(MOMENT, 'vi')).toBe('30/11/2026 08:05');
    expect(formatDateTime(MOMENT, 'en')).toBe('2026-11-30 08:05');
  });
});

describe('dateFormats', () => {
  it('resolves regional tags to their base language', () => {
    expect(dateFormats('vi-VN').date).toBe('DD/MM/YYYY');
    expect(dateFormats('en-GB').date).toBe('YYYY-MM-DD');
  });

  it('falls back to Vietnamese, the reference locale', () => {
    expect(dateFormats('fr').date).toBe('DD/MM/YYYY');
  });
});

describe('isDayFirst', () => {
  it('is true only for Vietnamese', () => {
    expect(isDayFirst('vi')).toBe(true);
    expect(isDayFirst('en')).toBe(false);
  });
});
