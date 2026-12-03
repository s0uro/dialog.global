import type { ProblemDetails, SystemInfo } from '@glucotrack/shared-types';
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
  const fetchImpl = options.fetch ?? globalThis.fetch.bind(globalThis);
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
      throw new NetworkError('The GlucoTrack service could not be reached.', { cause: error });
    }

    if (!response.ok) {
      throw new ApiError(response.status, await readProblem(response));
    }
    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  }

  return {
    request,
    system: {
      getInfo: (signal?: AbortSignal) => request<SystemInfo>('/system/info', { signal }),
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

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
