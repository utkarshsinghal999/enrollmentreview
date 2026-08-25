import { useCallback, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { QueueFilters } from './components/QueueFilters';
import { QueueTable } from './components/QueueTable';
import { DetailPanel } from './components/DetailPanel';
import { useSubmissions } from './hooks/useSubmissions';
import { useDebounce } from './hooks/useDebounce';
import type { Filters, SortValue, SubmissionDetail } from './types';

const DEFAULT_FILTERS: Filters = {
  query: '',
  group: '',
  reason: '',
  sort: 'priority_desc',
};

export function App() {
  const [liveQuery, setLiveQuery] = useState('');
  const debouncedQuery = useDebounce(liveQuery, 350);

  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const activeFilters: Filters = { ...filters, query: debouncedQuery };

  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Announce decisions via a live region.
  const [announcement, setAnnouncement] = useState('');

  const selectedRowRef = useRef<HTMLTableRowElement | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading, isError, isFetching, refetch } =
    useSubmissions(activeFilters);

  const hasFilters = !!(
    liveQuery ||
    filters.group ||
    filters.reason
  );

  function handleSelect(id: string) {
    setSelectedId((prev) => (prev === id ? null : id));
  }

  function handleClose() {
    setSelectedId(null);
    // Return focus to the previously selected row.
    const row = document.querySelector<HTMLElement>(`[data-id="${selectedId}"]`);
    row?.focus();
  }

  const handleDecided = useCallback(
    (updated: SubmissionDetail) => {
      const outcome =
        updated.status === 'APPROVED' ? 'approved' : 'returned for correction';
      const name = updated.applicant.name ?? updated.id;
      setAnnouncement(`${name} has been ${outcome}.`);
      // Clear announcement after screen readers pick it up.
      setTimeout(() => setAnnouncement(''), 4000);
    },
    [],
  );

  return (
    <div className="workbench">
      {/* Invisible live region for screen reader announcements */}
      <div
        role="status"
        aria-live="assertive"
        aria-atomic="true"
        className="visually-hidden"
      >
        {announcement}
      </div>

      <header className="workbench-header">
        <h1 className="workbench-header__title">Enrollment Review Workbench</h1>
        {data && (
          <span className="workbench-header__count" aria-live="polite" aria-atomic="true">
            {data.total} pending{data.total === 1 ? ' submission' : ' submissions'}
          </span>
        )}
      </header>

      <div className={`workbench-body${selectedId ? ' workbench-body--split' : ''}`}>
        <main className="queue-pane" aria-label="Review queue">
          <QueueFilters
            filters={filters}
            liveQuery={liveQuery}
            onQueryChange={setLiveQuery}
            onGroupChange={(g) => setFilters((f) => ({ ...f, group: g }))}
            onReasonChange={(r) => setFilters((f) => ({ ...f, reason: r }))}
            onSortChange={(s: SortValue) =>
              setFilters((f) => ({ ...f, sort: s }))
            }
            total={data?.total}
            isFetching={isFetching && !isLoading}
          />

          <QueueTable
            items={data?.items ?? []}
            selectedId={selectedId}
            isLoading={isLoading}
            isError={isError}
            hasFilters={hasFilters}
            onSelect={handleSelect}
            onRetry={() => void refetch()}
          />
        </main>

        {selectedId && (
          <DetailPanel
            key={selectedId}
            id={selectedId}
            filters={activeFilters}
            onClose={handleClose}
            onDecided={handleDecided}
          />
        )}
      </div>
    </div>
  );
}
