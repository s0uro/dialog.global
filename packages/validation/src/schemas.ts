import { z } from 'zod';
import { GLUCOSE_UNITS, SUPPORTED_LANGUAGES } from '@glucotrack/shared-types';
import { isPlausibleGlucose } from './glucose.ts';

/**
 * Zod schemas used by client forms. Error messages are translation keys (namespace
 * `validation`), resolved by the UI so validation errors are localized.
 */
export const glucoseUnitSchema = z.enum(GLUCOSE_UNITS);

export const languageSchema = z.enum(SUPPORTED_LANGUAGES);

export const glucoseValueSchema = z
  .object({
    value: z.number({ error: 'validation:required' }).finite({ error: 'validation:number' }),
    unit: glucoseUnitSchema,
  })
  .refine((reading) => isPlausibleGlucose(reading.value, reading.unit), {
    message: 'validation:glucose.outOfRange',
    path: ['value'],
  });

export type GlucoseValueInput = z.infer<typeof glucoseValueSchema>;
