import type {
  AccessTokenResponse,
  AuthenticatorSetup,
  Consent,
  CurrentUser,
  DailyGlucoseSummary,
  DailyNutrition,
  Dashboard,
  HealthProfile,
  Meal,
  RecordConsentInput,
  SaveMealInput,
  UpdateHealthProfileInput,
  UpdateProfileInput,
  GlucoseReading,
  GlucoseStatistics,
  MeasurementContext,
  MeasurementSource,
  Paged,
  Preferences,
  SaveGlucoseReadingInput,
  UpdatePreferencesInput,
  LoginInput,
  MfaStatus,
  ProblemDetails,
  RecoveryCodes,
  RegisterInput,
  SystemInfo,
} from '@glucotrack/shared-types';
import { ApiError, NetworkError } from './errors.ts';

export interface ApiClientOptions {
  /** Base URL of the API host, e.g. `https://api.example.com` or `''` for same-origin. */
  baseUrl: string;
  /** Returns the current access token, if the user is signed in. */
  getAccessToken?: () => string | undefined | Promise<string | undefined>;
  /** Returns the user's current UI language, sent as Accept-Language. */
  getLanguage?: () => string;
  /** Request timeout in milliseconds (default 15 s). */
  timeoutMs?: number;
  /** Injected for tests and non-browser runtimes. */
  fetch?: typeof fetch;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

const API_PREFIX = '/api/v1';

export function createApiClient(options: ApiClientOptions) {
  // Looked up per request so the global can be replaced (tests, polyfills) after creation.
  const fetchImpl: typeof fetch = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  const timeoutMs = options.timeoutMs ?? 15_000;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function request<T>(path: string, init: RequestOptions = {}): Promise<T> {
    if (!path.startsWith('/')) {
      throw new Error(`API paths must start with "/": received "${path}".`);
    }

    const headers: Record<string, string> = { Accept: 'application/json', ...init.headers };
    const language = options.getLanguage?.();
    if (language) {
      headers['Accept-Language'] = language;
    }
    const token = await options.getAccessToken?.();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    let body: string | undefined;
    if (init.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(init.body);
    }

    const timeout = AbortSignal.timeout(timeoutMs);
    const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;

    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}${API_PREFIX}${path}`, {
        method: init.method ?? 'GET',
        headers,
        body,
        signal,
        credentials: 'include',
      });
    } catch (error) {
      if (init.signal?.aborted) {
        throw error;
      }
      throw new NetworkError('The DIALOG service could not be reached.', { cause: error });
    }

    if (!response.ok) {
      throw new ApiError(response.status, await readProblem(response));
    }
    // 202/204, and cookie sign-in (200 with an empty body), carry no JSON.
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  return {
    request,
    preferences: {
      get: (signal?: AbortSignal) => request<Preferences>('/users/me/preferences', { signal }),
      update: (input: UpdatePreferencesInput) =>
        request<Preferences>('/users/me/preferences', { method: 'PUT', body: input }),
    },
    glucose: {
      list: (query: GlucoseListQuery = {}, signal?: AbortSignal) =>
        request<Paged<GlucoseReading>>(`/glucose-readings${toQuery(query)}`, { signal }),
      get: (id: string, signal?: AbortSignal) =>
        request<GlucoseReading>(`/glucose-readings/${encodeURIComponent(id)}`, { signal }),
      create: (input: SaveGlucoseReadingInput) =>
        request<GlucoseReading>('/glucose-readings', { method: 'POST', body: input }),
      update: (id: string, input: SaveGlucoseReadingInput) =>
        request<GlucoseReading>(`/glucose-readings/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: input,
        }),
      delete: (id: string) =>
        request<void>(`/glucose-readings/${encodeURIComponent(id)}`, { method: 'DELETE' }),
      statistics: (period: PeriodQuery = {}, signal?: AbortSignal) =>
        request<GlucoseStatistics>(`/glucose-readings/statistics${toQuery(period)}`, { signal }),
      dailySummary: (period: PeriodQuery = {}, signal?: AbortSignal) =>
        request<DailyGlucoseSummary>(`/glucose-readings/daily-summary${toQuery(period)}`, {
          signal,
        }),
    },
    dashboard: {
      get: (signal?: AbortSignal) => request<Dashboard>('/dashboard', { signal }),
    },
    meals: {
      list: (query: MealListQuery = {}, signal?: AbortSignal) =>
        request<Paged<Meal>>(`/meals${toQuery(query)}`, { signal }),
      get: (id: string, signal?: AbortSignal) =>
        request<Meal>(`/meals/${encodeURIComponent(id)}`, { signal }),
      create: (input: SaveMealInput) => request<Meal>('/meals', { method: 'POST', body: input }),
      update: (id: string, input: SaveMealInput) =>
        request<Meal>(`/meals/${encodeURIComponent(id)}`, { method: 'PUT', body: input }),
      delete: (id: string) =>
        request<void>(`/meals/${encodeURIComponent(id)}`, { method: 'DELETE' }),
      /** `date` is a local date (YYYY-MM-DD) in the user's time zone; defaults to today. */
      dailyTotals: (date?: string, signal?: AbortSignal) =>
        request<DailyNutrition>(`/meals/daily-totals${toQuery({ date })}`, { signal }),
    },
    healthProfile: {
      get: (signal?: AbortSignal) => request<HealthProfile>('/users/me/health-profile', { signal }),
      update: (input: UpdateHealthProfileInput) =>
        request<HealthProfile>('/users/me/health-profile', { method: 'PUT', body: input }),
    },
    consents: {
      /** The current state of each consent type. */
      list: (signal?: AbortSignal) => request<Consent[]>('/users/me/consents', { signal }),
      history: (signal?: AbortSignal) =>
        request<Consent[]>('/users/me/consents/history', { signal }),
      record: (input: RecordConsentInput) =>
        request<Consent>('/users/me/consents', { method: 'POST', body: input }),
    },
    system: {
      getInfo: (signal?: AbortSignal) => request<SystemInfo>('/system/info', { signal }),
    },
    auth: {
      register: (input: RegisterInput) =>
        request<void>('/auth/register', { method: 'POST', body: input }),
      confirmEmail: (userId: string, code: string) =>
        request<void>('/auth/confirm-email', { method: 'POST', body: { userId, code } }),
      resendConfirmation: (email: string) =>
        request<void>('/auth/resend-confirmation', { method: 'POST', body: { email } }),
      /** Web: sets an HttpOnly session cookie. */
      loginWithCookie: (input: LoginInput) =>
        request<void>('/auth/login?useCookies=true', { method: 'POST', body: input }),
      /** Mobile: returns an access/refresh token pair. */
      loginWithToken: (input: LoginInput) =>
        request<AccessTokenResponse>('/auth/login', { method: 'POST', body: input }),
      refresh: (refreshToken: string) =>
        request<AccessTokenResponse>('/auth/refresh', { method: 'POST', body: { refreshToken } }),
      logout: () => request<void>('/auth/logout', { method: 'POST' }),
      logoutEverywhere: () => request<void>('/auth/logout-everywhere', { method: 'POST' }),
      forgotPassword: (email: string) =>
        request<void>('/auth/forgot-password', { method: 'POST', body: { email } }),
      /** A parent or guardian approves a child's account (code from their email). */
      guardianConsent: (userId: string, code: string) =>
        request<void>('/auth/guardian-consent', { method: 'POST', body: { userId, code } }),
      /** Always 202; sends the guardian email again if the child's account still awaits approval. */
      resendGuardianConsent: (email: string) =>
        request<void>('/auth/resend-guardian-consent', { method: 'POST', body: { email } }),
      usernameAvailable: (username: string, signal?: AbortSignal) =>
        request<{ available: boolean }>(`/auth/username-available${toQuery({ username })}`, {
          signal,
        }),
      resetPassword: (email: string, code: string, newPassword: string) =>
        request<void>('/auth/reset-password', {
          method: 'POST',
          body: { email, code, newPassword },
        }),
    },
    account: {
      me: (signal?: AbortSignal) => request<CurrentUser>('/users/me', { signal }),
      updateProfile: (input: UpdateProfileInput) =>
        request<CurrentUser>('/users/me/profile', { method: 'PUT', body: input }),
      changePassword: (currentPassword: string, newPassword: string) =>
        request<void>('/users/me/password', {
          method: 'PUT',
          body: { currentPassword, newPassword },
        }),
      delete: (password: string) =>
        request<void>('/users/me', { method: 'DELETE', body: { password } }),
      mfaStatus: (signal?: AbortSignal) => request<MfaStatus>('/users/me/mfa', { signal }),
      setupAuthenticator: () =>
        request<AuthenticatorSetup>('/users/me/mfa/authenticator', { method: 'POST' }),
      enableMfa: (code: string) =>
        request<RecoveryCodes>('/users/me/mfa/enable', { method: 'POST', body: { code } }),
      disableMfa: (password: string) =>
        request<void>('/users/me/mfa/disable', { method: 'POST', body: { password } }),
      regenerateRecoveryCodes: (password: string) =>
        request<RecoveryCodes>('/users/me/mfa/recovery-codes', {
          method: 'POST',
          body: { password },
        }),
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

/** A half-open period `[from, to)` as ISO 8601 instants. */
export interface PeriodQuery {
  from?: string;
  to?: string;
}

export interface GlucoseListQuery extends PeriodQuery {
  context?: MeasurementContext;
  source?: MeasurementSource;
  page?: number;
  pageSize?: number;
}

export interface MealListQuery extends PeriodQuery {
  page?: number;
  pageSize?: number;
}

/** Builds `?a=1&b=2` from the defined values, in a stable order. */
export function toQuery(params: object): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

async function readProblem(response: Response): Promise<ProblemDetails | undefined> {
  const contentType = response.headers.get('Content-Type') ?? '';
  if (!contentType.includes('json')) {
    return undefined;
  }
  try {
    return (await response.json()) as ProblemDetails;
  } catch {
    return undefined;
  }
}
