/**
 * Types shared across DIALOG clients. String values match the API's JSON serialization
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

/** GET /api/v1/users/me */
export interface CurrentUser {
  id: string;
  email: string;
  emailConfirmed: boolean;
  displayName?: string | null;
  preferredLanguage: SupportedLanguage;
  twoFactorEnabled: boolean;
  createdAtUtc: string;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  /** International format, e.g. "+306900000000". */
  phoneNumber?: string | null;
  /** YYYY-MM-DD; set at registration only. */
  dateOfBirth?: string | null;
}

/** Token pair returned by POST /api/v1/auth/login (without cookies) and /auth/refresh. */
export interface AccessTokenResponse {
  tokenType: string;
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
}

export interface MfaStatus {
  enabled: boolean;
  hasAuthenticator: boolean;
  recoveryCodesLeft: number;
}

export interface AuthenticatorSetup {
  /** Shared secret, grouped in blocks of four for manual entry. */
  sharedKey: string;
  /** otpauth:// URI to render as a QR code. */
  authenticatorUri: string;
}

export interface RecoveryCodes {
  recoveryCodes: string[];
}

export interface RegisterInput {
  email: string;
  password: string;
  displayName?: string;
  preferredLanguage: SupportedLanguage;
  /** 3–30 letters, digits, dots or underscores; unique (case-insensitive). */
  username?: string;
  firstName?: string;
  lastName?: string;
  /** Optional; international format (spaces allowed). */
  phoneNumber?: string;
  /** YYYY-MM-DD. Below the consent age (15) `guardianEmail` is required. */
  dateOfBirth?: string;
  guardianEmail?: string;
}

/** PUT /users/me/profile. Date of birth and guardian cannot be changed. */
export interface UpdateProfileInput {
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  phoneNumber?: string | null;
  displayName?: string | null;
  preferredLanguage: SupportedLanguage;
}

export interface LoginInput {
  /** Email address or username. */
  email: string;
  password: string;
  rememberMe?: boolean;
  twoFactorCode?: string;
  recoveryCode?: string;
}

/** Stable `code` values of authentication problem responses (also translation keys). */
export const AUTH_PROBLEM_CODES = [
  'auth.invalid_credentials',
  'auth.two_factor_required',
  'auth.invalid_two_factor_code',
  'auth.locked_out',
  'auth.email_not_confirmed',
  'auth.invalid_token',
  'auth.invalid_refresh_token',
  'auth.invalid_password',
  'auth.mfa_already_enabled',
  'auth.mfa_not_enabled',
  'auth.guardian_consent_required',
  'auth.username_taken',
] as const;
export type AuthProblemCode = (typeof AUTH_PROBLEM_CODES)[number];

/* ---------- Phase 2: profile, preferences, consents (/api/v1/users/me) ---------- */

/** GET/PUT /users/me/health-profile */
export interface HealthProfile {
  diabetesType?: DiabetesType;
  diagnosisYear?: number;
  birthYear?: number;
  usesInsulin: boolean;
  usesGlucoseMonitor: boolean;
  updatedAtUtc?: string;
}
export type UpdateHealthProfileInput = Omit<HealthProfile, 'updatedAtUtc'>;

/** GET /users/me/preferences. Targets are given in `glucoseUnit` and in mg/dL. */
export interface Preferences {
  glucoseUnit: GlucoseUnit;
  targetLow: number;
  targetHigh: number;
  targetLowMgPerDl: number;
  targetHighMgPerDl: number;
  /** IANA time zone, e.g. "Europe/Athens". Days are grouped in this zone. */
  timeZone: string;
  updatedAtUtc?: string;
}

/** PUT /users/me/preferences. Targets are in `glucoseUnit`. */
export interface UpdatePreferencesInput {
  glucoseUnit: GlucoseUnit;
  targetLow: number;
  targetHigh: number;
  timeZone: string;
}

export const CONSENT_TYPES = [
  'termsOfService',
  'privacyPolicy',
  'healthDataProcessing',
  'productEmails',
] as const;
export type ConsentType = (typeof CONSENT_TYPES)[number];

export interface Consent {
  type: ConsentType;
  granted: boolean;
  version: string;
  recordedAtUtc: string;
}
export type RecordConsentInput = Omit<Consent, 'recordedAtUtc'>;

/* ---------- Phase 3: glucose, meals, dashboard ---------- */

export const MEASUREMENT_CONTEXTS = [
  'unspecified',
  'fasting',
  'beforeMeal',
  'afterMeal',
  'bedtime',
  'night',
  'exercise',
  'other',
] as const;
export type MeasurementContext = (typeof MEASUREMENT_CONTEXTS)[number];

export const RANGE_STATUSES = ['below', 'inRange', 'above'] as const;
/** A reading compared with the user's own target range. Not a clinical judgement. */
export type RangeStatus = (typeof RANGE_STATUSES)[number];

/** Paged list response. */
export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

/** A reading as recorded (`value`, `unit`) and converted to the user's unit (`displayValue`). */
export interface GlucoseReading {
  id: string;
  value: number;
  unit: GlucoseUnit;
  displayValue: number;
  displayUnit: GlucoseUnit;
  rangeStatus: RangeStatus;
  measuredAtUtc: string;
  source: MeasurementSource;
  context: MeasurementContext;
  note?: string;
  createdAtUtc: string;
  updatedAtUtc?: string;
}

/** POST/PUT /glucose-readings. The source is always set by the server. */
export interface SaveGlucoseReadingInput {
  value: number;
  unit: GlucoseUnit;
  /** ISO 8601 instant; at most 5 minutes in the future. */
  measuredAt: string;
  context?: MeasurementContext;
  note?: string;
}

/** GET /glucose-readings/statistics. Values are withheld when `sufficientData` is false. */
export interface GlucoseStatistics {
  fromUtc: string;
  toUtc: string;
  unit: GlucoseUnit;
  targetLow: number;
  targetHigh: number;
  readingCount: number;
  minimumReadings: number;
  sufficientData: boolean;
  average?: number;
  minimum?: number;
  maximum?: number;
  standardDeviation?: number;
  /** Shares of readings (not of time). */
  percentBelowRange?: number;
  percentInRange?: number;
  percentAboveRange?: number;
}

export interface DailyGlucoseSummaryDay {
  /** Local date (YYYY-MM-DD) in the user's time zone. */
  date: string;
  readingCount: number;
  average: number;
  minimum: number;
  maximum: number;
  inRangeCount: number;
}

export interface DailyGlucoseSummary {
  unit: GlucoseUnit;
  timeZone: string;
  days: DailyGlucoseSummaryDay[];
}

export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack', 'other'] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export interface MealItem {
  name: string;
  amountGrams?: number;
  carbohydratesGrams: number;
  proteinGrams?: number;
  fatGrams?: number;
  energyKcal?: number;
}

export interface Meal {
  id: string;
  eatenAtUtc: string;
  type: MealType;
  note?: string;
  items: MealItem[];
  totalCarbohydratesGrams: number;
  /** Sum of the known values; absent when no item has the nutrient. */
  totalProteinGrams?: number;
  totalFatGrams?: number;
  totalEnergyKcal?: number;
  createdAtUtc: string;
  updatedAtUtc?: string;
}

export interface SaveMealInput {
  eatenAt: string;
  type: MealType;
  note?: string;
  /** 1–50 items. */
  items: MealItem[];
}

export interface DailyNutrition {
  date: string;
  timeZone: string;
  mealCount: number;
  carbohydratesGrams: number;
  proteinGrams?: number;
  fatGrams?: number;
  energyKcal?: number;
}

/** GET /dashboard */
export interface Dashboard {
  unit: GlucoseUnit;
  targetLow: number;
  targetHigh: number;
  timeZone: string;
  today: string;
  latestReading?: GlucoseReading;
  todayStatistics: GlucoseStatistics;
  last14DaysStatistics: GlucoseStatistics;
  todayNutrition: DailyNutrition;
}
