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

/** GET /api/v1/users/me */
export interface CurrentUser {
  id: string;
  email: string;
  emailConfirmed: boolean;
  displayName?: string | null;
  preferredLanguage: SupportedLanguage;
  twoFactorEnabled: boolean;
  createdAtUtc: string;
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
}

export interface LoginInput {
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
] as const;
export type AuthProblemCode = (typeof AUTH_PROBLEM_CODES)[number];
