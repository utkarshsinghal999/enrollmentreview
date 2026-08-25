import type { Filters, SortValue } from '../types';
import { SORT_OPTIONS, KNOWN_GROUPS, KNOWN_REASONS } from '../utils/format';

interface Props {
  filters: Filters;
  liveQuery: string;
  onQueryChange: (q: string) => void;
  onGroupChange: (g: string) => void;
  onReasonChange: (r: string) => void;
  onSortChange: (s: SortValue) => void;
  total: number | undefined;
  isFetching: boolean;
}

export function QueueFilters({
  filters,
  liveQuery,
  onQueryChange,
  onGroupChange,
  onReasonChange,
  onSortChange,
  total,
  isFetching,
}: Props) {
  return (
    <div className="queue-filters" role="search" aria-label="Filter submissions">
      <div className="queue-filters__row">
        <div className="queue-filters__field queue-filters__field--search">
          <label htmlFor="search-input" className="visually-hidden">
            Search by applicant name or email
          </label>
          <div className="search-wrapper">
            <svg
              className="search-icon"
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="8.5" cy="8.5" r="5.5" />
              <line x1="13" y1="13" x2="18" y2="18" />
            </svg>
            <input
              id="search-input"
              type="search"
              className="input"
              placeholder="Search applicant name or email…"
              value={liveQuery}
              onChange={(e) => onQueryChange(e.target.value)}
              aria-label="Search by applicant name or email"
            />
            {isFetching && (
              <span className="search-spinner" aria-label="Searching…" role="status" />
            )}
          </div>
        </div>

        <div className="queue-filters__field">
          <label htmlFor="group-filter" className="visually-hidden">
            Filter by employer group
          </label>
          <select
            id="group-filter"
            className="input"
            value={filters.group}
            onChange={(e) => onGroupChange(e.target.value)}
            aria-label="Filter by employer group"
          >
            <option value="">All groups</option>
            {KNOWN_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div className="queue-filters__field">
          <label htmlFor="reason-filter" className="visually-hidden">
            Filter by review reason
          </label>
          <select
            id="reason-filter"
            className="input"
            value={filters.reason}
            onChange={(e) => onReasonChange(e.target.value)}
            aria-label="Filter by review reason"
          >
            <option value="">All reasons</option>
            {KNOWN_REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="queue-filters__field">
          <label htmlFor="sort-select" className="visually-hidden">
            Sort order
          </label>
          <select
            id="sort-select"
            className="input"
            value={filters.sort}
            onChange={(e) => onSortChange(e.target.value as SortValue)}
            aria-label="Sort order"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {(filters.query || filters.group || filters.reason) && (
        <div className="queue-filters__active">
          <span className="queue-filters__count" aria-live="polite" aria-atomic="true">
            {total !== undefined ? `${total} submission${total === 1 ? '' : 's'} matching filters` : ''}
          </span>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              onQueryChange('');
              onGroupChange('');
              onReasonChange('');
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
