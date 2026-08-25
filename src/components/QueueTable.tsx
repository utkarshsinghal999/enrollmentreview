import type { SubmissionListItem } from '../types';
import { QueueRow } from './QueueRow';

interface Props {
  items: SubmissionListItem[];
  selectedId: string | null;
  isLoading: boolean;
  isError: boolean;
  hasFilters: boolean;
  onSelect: (id: string) => void;
  onRetry: () => void;
}

export function QueueTable({
  items,
  selectedId,
  isLoading,
  isError,
  hasFilters,
  onSelect,
  onRetry,
}: Props) {
  if (isLoading) {
    return (
      <div className="queue-state" role="status" aria-live="polite">
        <div className="spinner" aria-hidden="true" />
        <p>Loading submissions…</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="queue-state queue-state--error" role="alert">
        <p className="queue-state__title">Could not load submissions</p>
        <p className="queue-state__body">
          The server returned an error. Check that the mock API is running.
        </p>
        <button type="button" className="btn btn--primary" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="queue-state" role="status" aria-live="polite">
        {hasFilters ? (
          <>
            <p className="queue-state__title">No submissions match</p>
            <p className="queue-state__body">
              Try adjusting your search terms or clearing the filters.
            </p>
          </>
        ) : (
          <>
            <p className="queue-state__title">Queue is empty</p>
            <p className="queue-state__body">
              All submissions have been decided.
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="queue-table-wrapper" role="region" aria-label="Submission queue">
      <table className="queue-table" aria-label="Enrollment submissions">
        <thead>
          <tr>
            <th scope="col" className="col-priority">Priority</th>
            <th scope="col" className="col-applicant">Applicant</th>
            <th scope="col" className="col-group">Employer Group</th>
            <th scope="col" className="col-product">Product</th>
            <th scope="col" className="col-coverage">Coverage</th>
            <th scope="col" className="col-submitted">Submitted</th>
            <th scope="col" className="col-reason">Reason</th>
            <th scope="col" className="col-status">Status</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {items.map((item) => (
            <QueueRow
              key={item.id}
              submission={item}
              isSelected={item.id === selectedId}
              onClick={onSelect}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
