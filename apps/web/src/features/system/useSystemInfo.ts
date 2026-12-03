import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.ts';

export const systemInfoQueryKey = ['system', 'info'] as const;

/** Fetches non-sensitive service metadata; used to verify connectivity to the backend. */
export function useSystemInfo() {
  return useQuery({
    queryKey: systemInfoQueryKey,
    queryFn: ({ signal }) => api.system.getInfo(signal),
    staleTime: 60_000,
  });
}
