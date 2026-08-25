import type { SubmissionListItem } from '../types';
import { PriorityBadge } from './PriorityBadge';
import { StatusBadge } from './StatusBadge';
import {
  formatCurrency,
  formatDate,
  labelForReason,
} from '../utils/format';

interface Props {
  submission: SubmissionListItem;
  isSelected: boolean;
  onClick: (id: string) => void;
}

export function QueueRow({ submission, isSelected, onClick }: Props) {
  const applicantName = submission.applicant.name ?? '(name missing)';
  const applicantEmail = submission.applicant.email;
  const groupName = submission.group?.name ?? (
    <span className="missing" aria-label="Group not identified">Group not identified</span>
  );

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(submission.id);
    }
  }

  return (
    <tr
      className={`queue-row${isSelected ? ' queue-row--selected' : ''}`}
      aria-selected={isSelected}
      tabIndex={0}
      role="row"
      onClick={() => onClick(submission.id)}
      onKeyDown={handleKeyDown}
      data-id={submission.id}
    >
      <td className="queue-row__cell queue-row__cell--priority">
        <PriorityBadge priority={submission.priority} />
      </td>
      <td className="queue-row__cell queue-row__cell--applicant">
        <span className="queue-row__name">{applicantName}</span>
        {applicantEmail ? (
          <span className="queue-row__email">{applicantEmail}</span>
        ) : (
          <span className="queue-row__email missing" aria-label="No email">No email</span>
        )}
      </td>
      <td className="queue-row__cell queue-row__cell--group">
        {groupName}
      </td>
      <td className="queue-row__cell queue-row__cell--product">
        {submission.product}
      </td>
      <td className="queue-row__cell queue-row__cell--coverage">
        {submission.coverageAmountCents == null ? (
          <span className="missing">—</span>
        ) : (
          formatCurrency(submission.coverageAmountCents)
        )}
      </td>
      <td className="queue-row__cell queue-row__cell--submitted">
        {submission.submittedAt ? (
          <time dateTime={submission.submittedAt}>
            {formatDate(submission.submittedAt)}
          </time>
        ) : (
          <span className="missing">No timestamp</span>
        )}
      </td>
      <td className="queue-row__cell queue-row__cell--reason">
        {submission.reviewReason ? (
          <span className="reason-tag">{labelForReason(submission.reviewReason)}</span>
        ) : (
          <span className="muted">—</span>
        )}
      </td>
      <td className="queue-row__cell queue-row__cell--status">
        <StatusBadge status={submission.status} />
      </td>
    </tr>
  );
}
