/** Period presets offered on the glucose page, in days. The API accepts at most 90. */
export const PERIOD_DAYS = [7, 14, 30, 90] as const;
export type PeriodDays = (typeof PERIOD_DAYS)[number];

/** The browser's time zone; times are entered and shown in it. */
export function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

const pad = (n: number) => String(n).padStart(2, '0');

/** A Date as the value of an `<input type="datetime-local">` in the browser's time zone. */
export function toLocalInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

/**
 * Parses a `datetime-local` value (no offset, browser time) into a Date.
 * Returns undefined for an empty or malformed value.
 */
export function fromLocalInputValue(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(value)) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Start of a period that ends now: `days` days ago, as an ISO instant. */
export function periodStart(days: number, now: Date = new Date()): string {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}

/** Accepts both "5.6" and the Greek "5,6". Empty or invalid input becomes NaN. */
export function parseDecimal(text: string): number {
  const normalized = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return Number.NaN;
  return Number(normalized);
}

/** Lists IANA time zones the browser knows, always including UTC and the given zones. */
export function timeZoneOptions(...include: string[]): string[] {
  const supported =
    typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
  return [...new Set(['UTC', ...include, ...supported])].sort((a, b) =>
    a === 'UTC' ? -1 : b === 'UTC' ? 1 : a.localeCompare(b),
  );
}
