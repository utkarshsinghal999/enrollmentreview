import type { Priority, Status, SortValue, SignalSeverity } from '../types';

const currencyFmt = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function formatCurrency(cents: number | null | undefined): string {
  if (cents == null) return '—';
  return currencyFmt.format(cents / 100);
}

const dateFmt = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const dateTimeFmt = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return value;
  // A bare date like "2026-11-03" parses in UTC; format without time so we
  // don't accidentally shift to the previous day in negative-offset timezones.
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  return isDateOnly ? dateFmt.format(new Date(value + 'T12:00:00')) : dateTimeFmt.format(new Date(ms));
}

export function formatDateShort(value: string | null | undefined): string {
  if (!value) return '—';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return value;
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  return isDateOnly
    ? dateFmt.format(new Date(value + 'T12:00:00'))
    : dateFmt.format(new Date(ms));
}

const REVIEW_REASON_LABELS: Record<string, string> = {
  COVERAGE_MISMATCH: 'Coverage Mismatch',
  MISSING_INFORMATION: 'Missing Information',
  DUPLICATE_RECORD: 'Duplicate Record',
  IDENTITY_MISMATCH: 'Identity Mismatch',
  BENEFICIARY_MISSING: 'Beneficiary Missing',
  GROUP_NOT_FOUND: 'Group Not Found',
  ZERO_COVERAGE: 'Zero Coverage',
  EVIDENCE_REQUIRED: 'Evidence Required',
  DATE_PRECISION: 'Date Precision',
  SALARY_MISMATCH: 'Salary Mismatch',
  DEPENDENT_ELIGIBILITY: 'Dependent Eligibility',
  AMOUNT_OUTLIER: 'Amount Outlier',
  EMPLOYMENT_STATUS: 'Employment Status',
  HOURS_BELOW_MINIMUM: 'Hours Below Minimum',
  LATE_ENROLLMENT: 'Late Enrollment',
  ADDRESS_MISMATCH: 'Address Mismatch',
  WAITING_PERIOD: 'Waiting Period',
  TOBACCO_STATUS: 'Tobacco Status',
  INVALID_EFFECTIVE_DATE: 'Invalid Effective Date',
};

export function labelForReason(reason: string | null | undefined): string {
  if (!reason) return '—';
  return REVIEW_REASON_LABELS[reason] ?? reason;
}

const STATUS_LABELS: Record<Status, string> = {
  NEEDS_REVIEW: 'Needs Review',
  AWAITING_DOCUMENTS: 'Awaiting Documents',
  APPROVED: 'Approved',
  RETURNED: 'Returned',
};

export function labelForStatus(status: Status): string {
  return STATUS_LABELS[status] ?? status;
}

const PRIORITY_LABELS: Record<Priority, string> = {
  URGENT: 'Urgent',
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
};

export function labelForPriority(priority: Priority | string): string {
  return PRIORITY_LABELS[priority as Priority] ?? priority;
}

export function labelForSeverity(severity: SignalSeverity): string {
  const map: Record<SignalSeverity, string> = {
    CRITICAL: 'Critical',
    HIGH: 'High',
    MEDIUM: 'Medium',
    LOW: 'Low',
  };
  return map[severity] ?? severity;
}

export const SORT_OPTIONS: { value: SortValue; label: string }[] = [
  { value: 'priority_desc', label: 'Priority (high first)' },
  { value: 'submitted_asc', label: 'Submitted (oldest first)' },
  { value: 'submitted_desc', label: 'Submitted (newest first)' },
  { value: 'applicant_asc', label: 'Applicant name (A–Z)' },
];

// All known groups for the filter dropdown, derived from mock data at build
// time. In a real app this would come from a dedicated API endpoint.
export const KNOWN_GROUPS: { id: string; name: string }[] = [
  { id: 'grp_northstar', name: 'Northstar Fabrication' },
  { id: 'grp_canyon', name: 'Canyon Ridge Hospitality' },
  { id: 'grp_sol', name: 'Sol y Mar Foods' },
  { id: 'grp_harbor', name: 'Harbor & Pine Consulting' },
  { id: 'grp_meridian', name: 'Meridian Community Health' },
  { id: 'grp_long', name: 'The Metropolitan Association…' },
  { id: 'grp_atlas', name: 'Atlas Retail Cooperative' },
  { id: 'grp_lumen', name: 'Lumen Learning Labs' },
  { id: 'grp_keystone', name: 'Keystone Civic Partners' },
];

export const KNOWN_REASONS: { value: string; label: string }[] = Object.entries(
  REVIEW_REASON_LABELS,
).map(([value, label]) => ({ value, label }));
