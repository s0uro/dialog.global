import {
  ApiError,
  NetworkError,
  type GlucoseListQuery,
  type PeriodQuery,
} from '@glucotrack/api-client';
import type { SaveGlucoseReadingInput, UpdatePreferencesInput } from '@glucotrack/shared-types';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { api } from '../../lib/api.ts';
import { handleSessionError } from '../auth/session.ts';

export const preferencesKey = ['preferences'] as const;
const glucoseKey = ['glucose'] as const;

export function usePreferences() {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: preferencesKey,
    queryFn: async ({ signal }) => {
      try {
        return await api.preferences.get(signal);
      } catch (error) {
        handleSessionError(queryClient, error);
        throw error;
      }
    },
  });
}

export function useReadings(query: GlucoseListQuery) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: [...glucoseKey, 'list', query],
    queryFn: async ({ signal }) => {
      try {
        return await api.glucose.list(query, signal);
      } catch (error) {
        handleSessionError(queryClient, error);
        throw error;
      }
    },
    placeholderData: keepPreviousData,
  });
}

export function useStatistics(period: PeriodQuery) {
  return useQuery({
    queryKey: [...glucoseKey, 'statistics', period],
    queryFn: ({ signal }) => api.glucose.statistics(period, signal),
  });
}

/** Invalidates everything derived from readings or preferences. */
function useInvalidateGlucose() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: glucoseKey }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
}

export function useSaveReading() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateGlucose();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: SaveGlucoseReadingInput }) =>
      id ? api.glucose.update(id, input) : api.glucose.create(input),
    onSuccess: invalidate,
    onError: (error) => handleSessionError(queryClient, error),
  });
}

export function useDeleteReading() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateGlucose();
  return useMutation({
    mutationFn: (id: string) => api.glucose.delete(id),
    onSuccess: invalidate,
    onError: (error) => handleSessionError(queryClient, error),
  });
}

export function useSavePreferences() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateGlucose();
  return useMutation({
    mutationFn: (input: UpdatePreferencesInput) => api.preferences.update(input),
    onSuccess: async (saved) => {
      queryClient.setQueryData(preferencesKey, saved);
      await invalidate();
    },
    onError: (error) => handleSessionError(queryClient, error),
  });
}

/**
 * A localized message for a failed glucose or preferences request. Problem codes such as
 * `glucose.measured_in_future` map to `glucose:errors.measured_in_future`.
 */
export function glucoseErrorMessage(t: TFunction, error: unknown): string {
  if (error instanceof ApiError) {
    const code = error.code;
    if (code) {
      const key = `glucose:errors.${code.slice(code.indexOf('.') + 1)}`;
      if (t(key, { defaultValue: '' })) return t(key);
    }
    if (error.status === 404) return t('glucose:errors.notFound');
    if (error.isRateLimited) return t('errors:rateLimited');
    if (error.status >= 500) return t('glucose:errors.service');
  }
  if (error instanceof NetworkError) return t('errors:network');
  return t('errors:unexpected');
}
