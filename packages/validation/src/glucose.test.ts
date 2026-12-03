import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { GlucoseUnit } from '@glucotrack/shared-types';
import {
  MG_PER_DL_PER_MMOL_PER_L,
  convertGlucose,
  glucoseForDisplay,
  isPlausibleGlucose,
  plausibleRange,
  roundHalfAwayFromZero,
} from './glucose.ts';
import { glucoseValueSchema } from './schemas.ts';

interface Vector {
  value: number;
  unit: GlucoseUnit;
  displayMgPerDl: number;
  displayMmolPerL: number;
}

const fixture = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../fixtures/glucose-conversion.json', import.meta.url)),
    'utf8',
  ),
) as {
  factorMgPerDlPerMmolPerL: number;
  valid: Vector[];
  outOfRange: { value: number; unit: GlucoseUnit }[];
};

describe('glucose conversion (shared vectors with the .NET backend)', () => {
  it('uses the same factor as the fixture', () => {
    expect(MG_PER_DL_PER_MMOL_PER_L).toBe(fixture.factorMgPerDlPerMmolPerL);
  });

  it.each(fixture.valid)('$value $unit displays as expected', (v) => {
    expect(glucoseForDisplay(v.value, v.unit, 'mgPerDl')).toBe(v.displayMgPerDl);
    expect(glucoseForDisplay(v.value, v.unit, 'mmolPerL')).toBe(v.displayMmolPerL);
    expect(isPlausibleGlucose(v.value, v.unit)).toBe(true);
  });

  it.each(fixture.outOfRange)('$value $unit is rejected', (v) => {
    expect(isPlausibleGlucose(v.value, v.unit)).toBe(false);
  });

  it('returns the original value unchanged when units match', () => {
    expect(convertGlucose(5.55, 'mmolPerL', 'mmolPerL')).toBe(5.55);
    expect(convertGlucose(123, 'mgPerDl', 'mgPerDl')).toBe(123);
  });

  it('accepts boundary values after a full-precision round trip', () => {
    const mmol = convertGlucose(10, 'mgPerDl', 'mmolPerL');
    expect(isPlausibleGlucose(convertGlucose(mmol, 'mmolPerL', 'mgPerDl'), 'mgPerDl')).toBe(true);
    expect(isPlausibleGlucose(mmol, 'mmolPerL')).toBe(true);
  });

  it('rejects non-finite values', () => {
    expect(isPlausibleGlucose(Number.NaN, 'mgPerDl')).toBe(false);
    expect(isPlausibleGlucose(Number.POSITIVE_INFINITY, 'mmolPerL')).toBe(false);
  });

  it('reports the plausible range in each unit', () => {
    expect(plausibleRange('mgPerDl')).toEqual({ min: 10, max: 1000 });
    expect(plausibleRange('mmolPerL')).toEqual({ min: 0.6, max: 55.5 });
  });
});

describe('roundHalfAwayFromZero', () => {
  it.each([
    [1.005, 2, 1.01],
    [5.55, 1, 5.6],
    [2.5, 0, 3],
    [-2.5, 0, -3],
    [0.15, 1, 0.2],
    [126.5, 0, 127],
    [7.25, 1, 7.3],
    [0, 1, 0],
  ])('round(%d, %d) = %d', (value, decimals, expected) => {
    expect(roundHalfAwayFromZero(value, decimals)).toBe(expected);
  });

  it('handles very small numbers written in exponent notation', () => {
    expect(roundHalfAwayFromZero(1e-7, 6)).toBe(0);
  });

  it('throws on non-finite input', () => {
    expect(() => roundHalfAwayFromZero(Number.NaN, 1)).toThrow(RangeError);
  });
});

describe('glucoseValueSchema', () => {
  it('accepts a plausible reading', () => {
    expect(glucoseValueSchema.safeParse({ value: 5.4, unit: 'mmolPerL' }).success).toBe(true);
  });

  it('returns a translation key for out-of-range values', () => {
    const result = glucoseValueSchema.safeParse({ value: 2000, unit: 'mgPerDl' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('validation:glucose.outOfRange');
    expect(result.error?.issues[0]?.path).toEqual(['value']);
  });

  it('rejects unknown units', () => {
    expect(glucoseValueSchema.safeParse({ value: 100, unit: 'mg' }).success).toBe(false);
  });
});
