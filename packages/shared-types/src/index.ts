/**
 * Types shared across GlucoTrack clients. String values match the API's JSON serialization
 * (camelCase enum names). When the OpenAPI document grows, these will be complemented by types
 * generated from it (see docs/api/API_SPEC.md).
 */

export const GLUCOSE_UNITS = ['mgPerDl', 'mmolPerL'] as const;
export type GlucoseUnit = (typeof GLUCOSE_UNITS)[number];

export const MEASUREMENT_SOURCES = ['manual', 'imported', 'cgm'] as const;
/** Where a measurement came from; preserved on every record. */
export type MeasurementSource = (typeof MEASUREMENT_SOURCES)[number];

export const DIABETES_TYPES = ['type1', 'type2', 'gestational', 'other', 'preferNotToSay'] as const;
export type DiabetesType = (typeof DIABETES_TYPES)[number];

export const SUPPORTED_LANGUAGES = ['en', 'el'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: SupportedLanguage = 'en';

/** RFC 9457 problem details as returned by the API for every error. */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  traceId?: string;
  /** Stable machine-readable code for business-rule errors; also a translation key. */
  code?: string;
  /** Field errors for validation problems. */
  errors?: Record<string, string[]>;
}

/** GET /api/v1/system/info */
export interface SystemInfo {
  service: string;
  version: string;
  apiVersion: string;
  serverTimeUtc: string;
  supportedLanguages: string[];
}
