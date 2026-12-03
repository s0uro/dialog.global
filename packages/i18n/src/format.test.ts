import { describe, expect, it } from 'vitest';
import { formatDateTime, formatGlucose, formatNumber } from './format.ts';
import { resolveLanguage } from './config.ts';

describe('resolveLanguage', () => {
  it.each([
    ['el-GR', 'el'],
    ['el', 'el'],
    ['EN_us', 'en'],
    ['de-DE', 'en'],
    [undefined, 'en'],
    ['', 'en'],
  ])('%s → %s', (tag, expected) => {
    expect(resolveLanguage(tag)).toBe(expected);
  });
});

describe('formatNumber', () => {
  it('uses locale decimal separators', () => {
    expect(formatNumber(5.6, 'en', 1)).toBe('5.6');
    expect(formatNumber(5.6, 'el', 1)).toBe('5,6');
  });

  it('pads to the requested decimals', () => {
    expect(formatNumber(10, 'en', 1)).toBe('10.0');
  });
});

describe('formatGlucose', () => {
  it('converts and localizes', () => {
    expect(formatGlucose(100, 'mgPerDl', 'mmolPerL', 'en')).toBe('5.6');
    expect(formatGlucose(100, 'mgPerDl', 'mmolPerL', 'el')).toBe('5,6');
    expect(formatGlucose(5.5, 'mmolPerL', 'mgPerDl', 'el')).toBe('99');
  });

  it('shows values in their recorded unit unchanged', () => {
    expect(formatGlucose(7.2, 'mmolPerL', 'mmolPerL', 'en')).toBe('7.2');
  });
});

describe('formatDateTime', () => {
  const instant = '2026-03-29T00:30:00Z';

  it('converts UTC to the user time zone, including DST transitions', () => {
    // Europe/Athens switches from UTC+2 to UTC+3 at 01:00 UTC on 29 March 2026.
    const options: Intl.DateTimeFormatOptions = {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    };
    expect(formatDateTime(instant, 'en-GB', 'Europe/Athens', options)).toBe('02:30');
    expect(formatDateTime('2026-03-29T01:30:00Z', 'en-GB', 'Europe/Athens', options)).toBe('04:30');
    expect(formatDateTime(instant, 'en-GB', 'UTC', options)).toBe('00:30');
  });

  it('rejects invalid dates', () => {
    expect(() => formatDateTime('not a date', 'en', 'UTC')).toThrow(RangeError);
  });
});
