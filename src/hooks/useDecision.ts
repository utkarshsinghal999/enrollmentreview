import { useMutation, useQueryClient } from '@tanstack/react-query';
import { postDecision, ApiError } from '../api/client';
import type { DecisionPayload } from '../api/client';
import type { Filters, SubmissionDetail } from '../types';

interface UseDecisionOptions {
  submissionId: string;
  filters: Filters;
  onSuccess: (updated: SubmissionDetail) => void;
}

export function useDecision({
  submissionId,
  filters,
  onSuccess,
}: UseDecisionOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: DecisionPayload) =>
      postDecision(submissionId, payload),

    onSuccess: (updated) => {
      // Push the updated record into the detail cache immediately.
      queryClient.setQueryData(['submission', submissionId], updated);

      // Invalidate the list so it refetches and drops the decided item.
      void queryClient.invalidateQueries({
        queryKey: ['submissions', filters],
      });

      onSuccess(updated);
    },

    onError: (error) => {
      // If the API returned a 409 with the updated submission, sync the cache
      // so the detail panel reflects whatever state the server decided.
      if (
        error instanceof ApiError &&
        (error.status === 409) &&
        error.body?.submission
      ) {
        queryClient.setQueryData(
          ['submission', submissionId],
          error.body.submission,
        );
        void queryClient.invalidateQueries({
          queryKey: ['submissions', filters],
        });
      }
    },
  });
}
