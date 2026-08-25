import type { ReviewSignal } from '../types';
import { labelForSeverity } from '../utils/format';

interface Props {
  signals: ReviewSignal[];
}

export function ReviewSignalsList({ signals }: Props) {
  if (signals.length === 0) {
    return (
      <p className="signals-empty">
        No review signals recorded for this submission.
      </p>
    );
  }

  return (
    <ul className="signals-list" aria-label="Review signals">
      {signals.map((signal) => (
        <li
          key={signal.code}
          className={`signal signal--${signal.severity.toLowerCase()}`}
        >
          <span className="signal__severity" aria-label={`Severity: ${labelForSeverity(signal.severity)}`}>
            {labelForSeverity(signal.severity)}
          </span>
          <span className="signal__message">{signal.message}</span>
          <span className="signal__field" aria-label={`Field: ${signal.field}`}>
            {signal.field}
          </span>
        </li>
      ))}
    </ul>
  );
}
