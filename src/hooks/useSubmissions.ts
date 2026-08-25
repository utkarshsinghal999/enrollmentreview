import { useQuery } from '@tanstack/react-query';
import { fetchSubmissions } from '../api/client';
import type { Filters } from '../types';

export function useSubmissions(filters: Filters) {
  return useQuery({
    queryKey: ['submissions', filters],
    queryFn: () => fetchSubmissions(filters),
    staleTime: 30_000,
    // Keep previous data visible while new results load so the table doesn't
    // flash blank on every filter change.
    placeholderData: (prev) => prev,
  });
}
