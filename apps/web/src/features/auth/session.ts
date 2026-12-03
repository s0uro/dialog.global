import { ApiError } from '@glucotrack/api-client';
import type { CurrentUser } from '@glucotrack/shared-types';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { api } from '../../lib/api.ts';

export const sessionQueryKey = ['session', 'me'] as const;

/** The signed-in user, `null` when signed out. The session itself is an HttpOnly cookie. */
export function useCurrentUser() {
  return useQuery<CurrentUser | null>({
    queryKey: sessionQueryKey,
    queryFn: async ({ signal }) => {
      try {
        return await api.account.me(signal);
      } catch (error) {
        if (error instanceof ApiError && error.isUnauthorized) {
          return null;
        }
        throw error;
      }
    },
    staleTime: 60_000,
  });
}

/** Forgets the cached user and every user-specific query (after sign-out or deletion). */
export function clearSession(queryClient: QueryClient) {
  queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'session' });
  queryClient.setQueryData(sessionQueryKey, null);
}

/** Call when an account request returns 401: the session expired or was revoked elsewhere. */
export function handleSessionError(queryClient: QueryClient, error: unknown) {
  if (error instanceof ApiError && error.isUnauthorized) {
    clearSession(queryClient);
  }
}

/**
 * Leaves the signed-in area, then forgets the session. Navigating first matters: clearing the
 * session while still on an /app page would make the route guard redirect with a returnTo.
 */
export function useLeaveSession() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async (to: string) => {
    // flushSync commits the new location before the session is cleared, so the /app route
    // guard never renders with an empty session (which would redirect to sign-in).
    await navigate(to, { replace: true, flushSync: true });
    clearSession(queryClient);
  };
}

export function useSignOut() {
  const leave = useLeaveSession();
  return useMutation({
    mutationFn: () => api.auth.logout(),
    // Signed out either way: an expired session also means "signed out".
    onSettled: () => leave('/login'),
  });
}

/** Only same-app paths are allowed as post-login destinations (no open redirects). */
export function safeReturnTo(value: string | null): string {
  if (value && value.startsWith('/app') && !value.startsWith('//')) {
    return value;
  }
  return '/app';
}
