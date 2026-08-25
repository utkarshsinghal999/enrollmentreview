import type {
  ListResponse,
  SubmissionDetail,
  Filters,
  ApiErrorBody,
} from '../types';

const BASE = '/api';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly body: ApiErrorBody | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);

  if (!res.ok) {
    const body: ApiErrorBody | null = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      body?.error?.code ?? 'UNKNOWN_ERROR',
      body?.error?.message ?? `HTTP ${res.status}`,
      body,
    );
  }

  return res.json() as Promise<T>;
}

export function fetchSubmissions(filters: Filters): Promise<ListResponse> {
  const params = new URLSearchParams();
  if (filters.query) params.set('query', filters.query);
  if (filters.group) params.set('group', filters.group);
  if (filters.reason) params.set('reason', filters.reason);
  params.set('sort', filters.sort);
  return apiFetch<ListResponse>(`${BASE}/submissions?${params}`);
}

export function fetchSubmissionDetail(id: string): Promise<SubmissionDetail> {
  return apiFetch<SubmissionDetail>(
    `${BASE}/submissions/${encodeURIComponent(id)}`,
  );
}

export interface DecisionPayload {
  decision: 'APPROVE' | 'RETURN';
  note?: string;
}

export function postDecision(
  id: string,
  payload: DecisionPayload,
): Promise<SubmissionDetail> {
  return apiFetch<SubmissionDetail>(
    `${BASE}/submissions/${encodeURIComponent(id)}/decision`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
}
