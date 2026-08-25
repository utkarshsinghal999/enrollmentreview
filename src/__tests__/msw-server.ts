import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { SubmissionListItem, SubmissionDetail, ListResponse } from '../../types';

export const MOCK_SUBMISSION: SubmissionDetail = {
  id: 'sub_1042',
  applicant: { name: 'Alex Morgan', email: 'alex.morgan@example.com' },
  group: { id: 'grp_northstar', name: 'Northstar Fabrication' },
  product: 'Voluntary Life',
  coverageAmountCents: 25000000,
  submittedAt: '2026-11-01T08:30:00-05:00',
  effectiveDate: '2027-01-01',
  reviewReason: 'COVERAGE_MISMATCH',
  priority: 'HIGH',
  status: 'NEEDS_REVIEW',
  employee: {
    employeeId: 'NS-1842',
    dateOfBirth: '1987-04-18',
    phone: '+1-206-555-0142',
    address: {
      line1: '413 Alder Street',
      line2: null,
      city: 'Seattle',
      state: 'WA',
      postalCode: '98104',
    },
  },
  employment: {
    employmentStatus: 'ACTIVE',
    hireDate: '2021-06-14',
    annualSalaryCents: 9200000,
    occupation: 'Plant supervisor',
    hoursPerWeek: 40,
  },
  election: {
    planName: 'Employee Voluntary Life',
    requestedCoverageCents: 25000000,
    beneficiaryCount: 1,
    tobaccoUse: false,
  },
  existingCoverage: {
    coverageAmountCents: 15000000,
    effectiveDate: '2025-01-01',
    policyNumber: 'VL-881204',
  },
  reviewSignals: [
    {
      code: 'COVERAGE_MISMATCH',
      severity: 'HIGH',
      field: 'election.requestedCoverageCents',
      message: 'Requested coverage differs from the enrollment platform.',
    },
  ],
};

export const MOCK_FAILING_SUBMISSION: SubmissionDetail = {
  ...MOCK_SUBMISSION,
  id: 'sub_1052',
  applicant: { name: 'Noah Williams', email: 'noah.williams@canyon.example' },
};

const listItem = (sub: SubmissionDetail): SubmissionListItem => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { employee, employment, election, existingCoverage, reviewSignals, ...rest } = sub;
  return rest;
};

export const server = setupServer(
  http.get('/api/submissions', () => {
    const response: ListResponse = {
      items: [listItem(MOCK_SUBMISSION), listItem(MOCK_FAILING_SUBMISSION)],
      total: 2,
    };
    return HttpResponse.json(response);
  }),

  http.get('/api/submissions/:id', ({ params }) => {
    const id = params.id as string;
    if (id === 'sub_1052') return HttpResponse.json(MOCK_FAILING_SUBMISSION);
    return HttpResponse.json(MOCK_SUBMISSION);
  }),

  http.post('/api/submissions/:id/decision', async ({ request, params }) => {
    const id = params.id as string;
    const body = await request.json() as { decision: string; note?: string };

    if (id === 'sub_1052') {
      return HttpResponse.json(
        { error: { code: 'TEMPORARILY_UNAVAILABLE', message: 'Service unavailable. Please retry.' } },
        { status: 503 },
      );
    }

    const updated: SubmissionDetail = {
      ...MOCK_SUBMISSION,
      status: body.decision === 'APPROVE' ? 'APPROVED' : 'RETURNED',
      decision: {
        type: body.decision as 'APPROVE' | 'RETURN',
        note: body.note ?? null,
        reviewedBy: 'Current operations reviewer',
      },
      decidedAt: new Date().toISOString(),
    };
    return HttpResponse.json(updated);
  }),
);
