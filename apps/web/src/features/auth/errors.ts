import { ApiError, NetworkError } from '@glucotrack/api-client';
import type { TFunction } from 'i18next';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

/** A localized, user-facing message for a failed account request. */
export function authErrorMessage(t: TFunction, error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code?.startsWith('auth.')) {
      return t(`auth:errors.${error.code.slice('auth.'.length)}`);
    }
    if (error.isRateLimited) {
      return t('errors:rateLimited');
    }
    // No API behind this deployment (e.g. a static preview) or the service is failing.
    if (error.status === 404 || error.status >= 500) {
      return t('auth:serviceUnavailable');
    }
  }
  if (error instanceof NetworkError) {
    return t('errors:network');
  }
  return t('errors:unexpected');
}

/**
 * Copies server-side field errors onto the form. The API's messages are English; known fields
 * get the matching localized client message where possible.
 * Returns true when at least one field error was applied.
 */
export function applyServerFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fieldMap: Partial<Record<string, Path<T>>>,
): boolean {
  if (!(error instanceof ApiError) || !error.isValidation) {
    return false;
  }
  let applied = false;
  for (const [field, messages] of Object.entries(error.fieldErrors)) {
    const target = fieldMap[field];
    if (target && messages[0]) {
      setError(target, { type: 'server', message: messages[0] });
      applied = true;
    }
  }
  return applied;
}
