export type Priority = 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';
export type Status =
  | 'NEEDS_REVIEW'
  | 'AWAITING_DOCUMENTS'
  | 'APPROVED'
  | 'RETURNED';
export type SortValue =
  | 'priority_desc'
  | 'submitted_desc'
  | 'submitted_asc'
  | 'applicant_asc';

export interface Applicant {
  name: string | null;
  email: string | null;
}

export interface Group {
  id: string;
  name: string;
}

export interface SubmissionListItem {
  id: string;
  applicant: Applicant;
  group: Group | null;
  product: string;
  coverageAmountCents: number | null;
  submittedAt: string | null;
  effectiveDate: string | null;
  reviewReason: string | null;
  priority: Priority;
  status: Status;
}

export interface Address {
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
}

export interface Employee {
  employeeId: string;
  dateOfBirth: string | null;
  phone: string | null;
  address: Address | null;
}

export interface Employment {
  employmentStatus: string;
  hireDate: string;
  terminationDate?: string | null;
  annualSalaryCents: number;
  occupation: string;
  hoursPerWeek: number;
}

export interface Election {
  planName: string;
  requestedCoverageCents: number | null;
  beneficiaryCount: number;
  tobaccoUse: boolean | null;
}

export interface ExistingCoverage {
  coverageAmountCents: number;
  effectiveDate: string;
  policyNumber: string;
}

export type SignalSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface ReviewSignal {
  code: string;
  severity: SignalSeverity;
  field: string;
  message: string;
}

export interface DecisionRecord {
  type: 'APPROVE' | 'RETURN';
  note: string | null;
  reviewedBy: string;
}

export interface SubmissionDetail extends SubmissionListItem {
  employee: Employee | null;
  employment: Employment | null;
  election: Election | null;
  existingCoverage: ExistingCoverage | null;
  reviewSignals: ReviewSignal[];
  decision?: DecisionRecord | null;
  decidedAt?: string | null;
}

export interface ListResponse {
  items: SubmissionListItem[];
  total: number;
}

export interface Filters {
  query: string;
  group: string;
  reason: string;
  sort: SortValue;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  submission?: SubmissionDetail;
}
