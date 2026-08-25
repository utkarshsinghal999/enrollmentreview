import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from '../App';
import {
  server,
  MOCK_SUBMISSION,
  MOCK_FAILING_SUBMISSION,
} from './msw-server';

function renderApp() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  );
}

describe('Review queue', () => {
  it('renders the queue with submission rows', async () => {
    renderApp();

    await waitFor(() => {
      expect(screen.getByText('Alex Morgan')).toBeInTheDocument();
    });

    expect(screen.getByText('Noah Williams')).toBeInTheDocument();
    // Both mock submissions are from Northstar Fabrication, so multiple elements are expected.
    expect(screen.getAllByText('Northstar Fabrication').length).toBeGreaterThanOrEqual(1);
  });

  it('shows an error state when the list endpoint fails', async () => {
    server.use(
      http.get('/api/submissions', () =>
        HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'Oops' } }, { status: 500 }),
      ),
    );

    renderApp();

    await waitFor(() => {
      expect(screen.getByText(/could not load submissions/i)).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });

  it('shows empty state when no submissions match filters', async () => {
    server.use(
      http.get('/api/submissions', () =>
        HttpResponse.json({ items: [], total: 0 }),
      ),
    );

    renderApp();

    await waitFor(() => {
      expect(screen.getByText(/queue is empty/i)).toBeInTheDocument();
    });
  });
});

describe('Detail panel', () => {
  it('opens when a queue row is clicked', async () => {
    const user = userEvent.setup();
    renderApp();

    await waitFor(() => {
      expect(screen.getByText('Alex Morgan')).toBeInTheDocument();
    });

    await user.click(screen.getByText('Alex Morgan'));

    await waitFor(() => {
      // The detail panel title is the applicant name
      expect(screen.getAllByText('Alex Morgan').length).toBeGreaterThan(1);
    });

    expect(screen.getByText('NS-1842')).toBeInTheDocument();
  });

  it('closes when the close button is activated', async () => {
    const user = userEvent.setup();
    renderApp();

    await waitFor(() => screen.getByText('Alex Morgan'));
    await user.click(screen.getByText('Alex Morgan'));
    await waitFor(() => screen.getAllByText('Alex Morgan'));

    await user.click(screen.getByRole('button', { name: /close submission detail/i }));

    await waitFor(() => {
      expect(screen.queryByRole('region', { name: /submission detail/i })).not.toBeInTheDocument();
    });
  });

  it('closes with Escape key', async () => {
    const user = userEvent.setup();
    renderApp();

    await waitFor(() => screen.getByText('Alex Morgan'));
    await user.click(screen.getByText('Alex Morgan'));
    await waitFor(() => screen.getAllByText('Alex Morgan'));

    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    });
  });
});

describe('Review actions – approve', () => {
  it('submits approval and shows decided state', async () => {
    const user = userEvent.setup();
    renderApp();

    await waitFor(() => screen.getByText('Alex Morgan'));
    await user.click(screen.getByText('Alex Morgan'));
    await waitFor(() => screen.getByText(/record decision/i));

    await user.click(screen.getByRole('radio', { name: /approve/i }));
    await user.click(screen.getByRole('button', { name: /confirm approval/i }));

    await waitFor(() => {
      expect(screen.getByText('Decision recorded')).toBeInTheDocument();
    });

    // Both the status badge and the decided-summary show "Approved".
    expect(screen.getAllByText('Approved').length).toBeGreaterThanOrEqual(1);
  });

  it('refetches the list after a successful approval', async () => {
    const listFetchSpy = vi.fn();

    const user = userEvent.setup();
    renderApp();

    // Wait for the initial load BEFORE overriding the handler, so Alex Morgan appears.
    await waitFor(() => screen.getByText('Alex Morgan'));
    await user.click(screen.getByText('Alex Morgan'));
    await waitFor(() => screen.getByText(/record decision/i));

    // Override now so subsequent list fetches (after the decision) use the spy.
    server.use(
      http.get('/api/submissions', () => {
        listFetchSpy();
        return HttpResponse.json({ items: [], total: 0 });
      }),
    );

    const callsBefore = listFetchSpy.mock.calls.length;

    await user.click(screen.getByRole('radio', { name: /approve/i }));
    await user.click(screen.getByRole('button', { name: /confirm approval/i }));

    await waitFor(() => {
      expect(listFetchSpy.mock.calls.length).toBeGreaterThan(callsBefore);
    });
  });
});

describe('Review actions – return for correction', () => {
  it('requires a note before allowing submission', async () => {
    const user = userEvent.setup();
    renderApp();

    await waitFor(() => screen.getByText('Alex Morgan'));
    await user.click(screen.getByText('Alex Morgan'));
    await waitFor(() => screen.getByText(/record decision/i));

    await user.click(screen.getByRole('radio', { name: /return for correction/i }));

    // Submit without note
    await user.click(screen.getByRole('button', { name: /confirm return/i }));

    expect(screen.getByText(/note is required/i)).toBeInTheDocument();
  });

  it('successfully returns with a note', async () => {
    const user = userEvent.setup();
    renderApp();

    await waitFor(() => screen.getByText('Alex Morgan'));
    await user.click(screen.getByText('Alex Morgan'));
    await waitFor(() => screen.getByText(/record decision/i));

    await user.click(screen.getByRole('radio', { name: /return for correction/i }));
    await user.type(screen.getByRole('textbox', { name: /note/i }), 'Missing beneficiary information.');
    await user.click(screen.getByRole('button', { name: /confirm return/i }));

    await waitFor(() => {
      expect(screen.getByText('Decision recorded')).toBeInTheDocument();
    });

    expect(screen.getByText('Returned for correction')).toBeInTheDocument();
  });
});

describe('Review actions – failure and retry', () => {
  it('shows a retry error message on 503 and allows retry to succeed', async () => {
    let attempt = 0;
    server.use(
      http.post('/api/submissions/sub_1042/decision', async () => {
        attempt += 1;
        if (attempt === 1) {
          return HttpResponse.json(
            { error: { code: 'TEMPORARILY_UNAVAILABLE', message: 'Unavailable' } },
            { status: 503 },
          );
        }
        const updated = {
          ...MOCK_SUBMISSION,
          status: 'APPROVED',
          decision: { type: 'APPROVE', note: null, reviewedBy: 'Current operations reviewer' },
          decidedAt: new Date().toISOString(),
        };
        return HttpResponse.json(updated);
      }),
    );

    const user = userEvent.setup();
    renderApp();

    await waitFor(() => screen.getByText('Alex Morgan'));
    await user.click(screen.getByText('Alex Morgan'));
    await waitFor(() => screen.getByText(/record decision/i));

    await user.click(screen.getByRole('radio', { name: /approve/i }));
    await user.click(screen.getByRole('button', { name: /confirm approval/i }));

    // Error state with retry button
    await waitFor(() => {
      expect(screen.getByText(/temporarily unavailable/i)).toBeInTheDocument();
    });

    // Retry should succeed
    await user.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByText('Decision recorded')).toBeInTheDocument();
    });
  });

  it('handles 409 conflict gracefully', async () => {
    server.use(
      http.post('/api/submissions/sub_1042/decision', async () => {
        const conflicted = {
          ...MOCK_SUBMISSION,
          status: 'APPROVED',
          decision: { type: 'APPROVE', note: null, reviewedBy: 'Another operations reviewer' },
          decidedAt: new Date().toISOString(),
        };
        return HttpResponse.json(
          { error: { code: 'REVIEW_CONFLICT', message: 'Another reviewer decided first.' }, submission: conflicted },
          { status: 409 },
        );
      }),
    );

    const user = userEvent.setup();
    renderApp();

    await waitFor(() => screen.getByText('Alex Morgan'));
    await user.click(screen.getByText('Alex Morgan'));
    await waitFor(() => screen.getByText(/record decision/i));

    await user.click(screen.getByRole('radio', { name: /approve/i }));
    await user.click(screen.getByRole('button', { name: /confirm approval/i }));

    // The decided-summary shows "Another operations reviewer" as the reviewedBy value.
    await waitFor(() => {
      expect(screen.getByText(/another operations reviewer/i)).toBeInTheDocument();
    });
  });
});

describe('Prevent duplicate actions', () => {
  it('does not show the decision form for an already-decided submission', async () => {
    const decidedSubmission = {
      ...MOCK_SUBMISSION,
      status: 'APPROVED' as const,
      decision: { type: 'APPROVE' as const, note: null, reviewedBy: 'ops' },
      decidedAt: '2026-11-01T10:00:00Z',
    };

    server.use(
      http.get('/api/submissions/sub_1042', () =>
        HttpResponse.json(decidedSubmission),
      ),
    );

    const user = userEvent.setup();
    renderApp();

    await waitFor(() => screen.getByText('Alex Morgan'));
    await user.click(screen.getByText('Alex Morgan'));

    await waitFor(() => {
      expect(screen.getByText('Decision recorded')).toBeInTheDocument();
    });

    expect(screen.queryByText(/record decision/i)).not.toBeInTheDocument();
  });
});
