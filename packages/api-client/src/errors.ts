import type { ProblemDetails } from '@glucotrack/shared-types';

/** An HTTP error response from the API, carrying its RFC 9457 problem details when present. */
export class ApiError extends Error {
  readonly status: number;
  readonly problem: ProblemDetails | undefined;

  constructor(status: number, problem?: ProblemDetails) {
    super(problem?.title ?? `Request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
  }

  get isValidation(): boolean {
    return this.status === 400 && this.problem?.errors !== undefined;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isRateLimited(): boolean {
    return this.status === 429;
  }

  /** The problem's machine-readable `code` (e.g. `auth.invalid_credentials`), if any. */
  get code(): string | undefined {
    return this.problem?.code;
  }

  /** Field errors keyed by camelCase field name. */
  get fieldErrors(): Record<string, string[]> {
    return this.problem?.errors ?? {};
  }
}

/** The API could not be reached (offline, DNS, CORS, timeout). */
export class NetworkError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'NetworkError';
  }
}
