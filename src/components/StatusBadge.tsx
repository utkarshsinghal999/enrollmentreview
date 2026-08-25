import type { Status } from '../types';
import { labelForStatus } from '../utils/format';

interface Props {
  status: Status;
}

export function StatusBadge({ status }: Props) {
  return (
    <span className={`badge badge--status badge--status-${status.toLowerCase().replace('_', '-')}`}>
      {labelForStatus(status)}
    </span>
  );
}
