import { useQuery } from '@tanstack/react-query';
import { fetchSubmissionDetail } from '../api/client';

export function useSubmissionDetail(id: string | null) {
  return useQuery({
    queryKey: ['submission', id],
    queryFn: () => fetchSubmissionDetail(id!),
    enabled: id !== null,
    staleTime: 60_000,
  });
}
