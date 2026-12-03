import type { GlucoseUnit } from '@glucotrack/shared-types';

/**
 * Glucose concentration conversion — must stay identical to
 * backend/src/GlucoTrack.Domain/Glucose/GlucoseConcentration.cs. Both are tested against the
 * shared vectors in fixtures/glucose-conversion.json.
 *
 * 1 mmol/L = 18.0156 mg/dL (molar mass of glucose, 180.156 g/mol).
 */
export const MG_PER_DL_PER_MMOL_PER_L = 18.0156;

/** Plausible range accepted for a single reading, in mg/dL. */
export const GLUCOSE_MIN_MG_PER_DL = 10;
export const GLUCOSE_MAX_MG_PER_DL = 1000;

const RANGE_CHECK_DECIMALS = 6;

/**
 * Rounds half away from zero to `decimals` places using decimal-string arithmetic, avoiding
 * binary floating-point artefacts such as `Math.round(1.005 * 100) === 100`.
 */
export function roundHalfAwayFromZero(value: number, decimals: number): number {
  if (!Number.isFinite(value)) {
    throw new RangeError('Cannot round a non-finite number.');
  }
  const sign = value < 0 ? -1 : 1;
  const magnitude = Math.abs(value);
  const text = String(magnitude);
  if (text.includes('e')) {
    // Very small or very large magnitudes are already printed in exponent form; decimal
    // midpoint artefacts cannot occur at the precisions we use, so plain arithmetic is exact enough.
    const factor = 10 ** decimals;
    return (sign * Math.round(magnitude * factor)) / factor || 0;
  }
  const rounded = Math.round(Number(`${text}e${decimals}`));
  return sign * Number(`${rounded}e-${decimals}`) || 0;
}

export function displayDecimals(unit: GlucoseUnit): number {
  return unit === 'mmolPerL' ? 1 : 0;
}

/** Converts at full precision. The original value is never modified. */
export function convertGlucose(value: number, from: GlucoseUnit, to: GlucoseUnit): number {
  if (from === to) {
    return value;
  }
  return from === 'mgPerDl' ? value / MG_PER_DL_PER_MMOL_PER_L : value * MG_PER_DL_PER_MMOL_PER_L;
}

/** Converts and rounds for display: whole mg/dL, one decimal mmol/L. */
export function glucoseForDisplay(value: number, from: GlucoseUnit, to: GlucoseUnit): number {
  return roundHalfAwayFromZero(convertGlucose(value, from, to), displayDecimals(to));
}

/** True when the value lies in the plausible range (10–1000 mg/dL or the mmol/L equivalent). */
export function isPlausibleGlucose(value: number, unit: GlucoseUnit): boolean {
  if (!Number.isFinite(value)) {
    return false;
  }
  const mgPerDl = roundHalfAwayFromZero(
    convertGlucose(value, unit, 'mgPerDl'),
    RANGE_CHECK_DECIMALS,
  );
  return mgPerDl >= GLUCOSE_MIN_MG_PER_DL && mgPerDl <= GLUCOSE_MAX_MG_PER_DL;
}

/** Plausible range bounds expressed in a unit, rounded for display in form hints. */
export function plausibleRange(unit: GlucoseUnit): { min: number; max: number } {
  return {
    min: glucoseForDisplay(GLUCOSE_MIN_MG_PER_DL, 'mgPerDl', unit),
    max: glucoseForDisplay(GLUCOSE_MAX_MG_PER_DL, 'mgPerDl', unit),
  };
}
