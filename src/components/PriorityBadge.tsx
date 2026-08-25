import type { Priority } from '../types';
import { labelForPriority } from '../utils/format';

interface Props {
  priority: Priority | string;
}

export function PriorityBadge({ priority }: Props) {
  return (
    <span className={`badge badge--priority badge--priority-${priority.toLowerCase()}`}>
      {labelForPriority(priority)}
    </span>
  );
}
