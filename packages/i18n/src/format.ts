import type { GlucoseUnit } from '@glucotrack/shared-types';
import { displayDecimals, glucoseForDisplay } from '@glucotrack/validation';

/** Formats a number with a fixed number of decimals using the locale's separators. */
export function formatNumber(value: number, locale: string, decimals = 0): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: true,
  }).format(value);
}

/**
 * Formats a glucose value recorded in `recordedUnit` for display in `displayUnit`, with the
 * conventional precision and localized separators (e.g. `5,6` in Greek).
 */
export function formatGlucose(
  value: number,
  recordedUnit: GlucoseUnit,
  displayUnit: GlucoseUnit,
  locale: string,
): string {
  return formatNumber(
    glucoseForDisplay(value, recordedUnit, displayUnit),
    locale,
    displayDecimals(displayUnit),
  );
}

/**
 * Formats a UTC instant for display in the user's time zone. Timestamps are stored and
 * transmitted in UTC; conversion to local time happens only here, at the edge.
 */
export function formatDateTime(
  utc: string | Date,
  locale: string,
  timeZone: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' },
): string {
  const date = typeof utc === 'string' ? new Date(utc) : utc;
  if (Number.isNaN(date.getTime())) {
    throw new RangeError(`Invalid date: ${String(utc)}`);
  }
  return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(date);
}
