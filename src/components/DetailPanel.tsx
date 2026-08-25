import { useEffect, useRef } from 'react';
import { useSubmissionDetail } from '../hooks/useSubmissionDetail';
import { ReviewSignalsList } from './ReviewSignalsList';
import { ReviewActions } from './ReviewActions';
import { StatusBadge } from './StatusBadge';
import { PriorityBadge } from './PriorityBadge';
import {
  formatCurrency,
  formatDate,
  formatDateShort,
  labelForReason,
} from '../utils/format';
import type { Filters, SubmissionDetail } from '../types';

interface Props {
  id: string;
  filters: Filters;
  onClose: () => void;
  onDecided: (updated: SubmissionDetail) => void;
}

function Field({
  label,
  value,
  missing,
}: {
  label: string;
  value: React.ReactNode;
  missing?: boolean;
}) {
  return (
    <div className="detail-field">
      <dt className="detail-field__label">{label}</dt>
      <dd className={`detail-field__value${missing ? ' missing' : ''}`}>
        {missing ? '—' : value}
      </dd>
    </div>
  );
}

export function DetailPanel({ id, filters, onClose, onDecided }: Props) {
  const { data, isLoading, isError, refetch } = useSubmissionDetail(id);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  // Move focus into the panel when it opens.
  useEffect(() => {
    closeButtonRef.current?.focus();
  }, [id]);

  // Trap focus within the panel on Escape to close.
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      onClose();
    }
  }

  const sub = data;
  const applicantName = sub?.applicant.name ?? '(name missing)';

  return (
    <aside
      ref={panelRef}
      className="detail-panel"
      aria-label={`Submission detail: ${applicantName}`}
      onKeyDown={handleKeyDown}
    >
      <div className="detail-panel__header">
        <div className="detail-panel__header-text">
          <h2 className="detail-panel__title">{applicantName}</h2>
          {sub && (
            <div className="detail-panel__badges">
              <PriorityBadge priority={sub.priority} />
              <StatusBadge status={sub.status} />
            </div>
          )}
        </div>
        <button
          ref={closeButtonRef}
          type="button"
          className="btn btn--icon"
          onClick={onClose}
          aria-label="Close submission detail"
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <line x1="4" y1="4" x2="16" y2="16" />
            <line x1="16" y1="4" x2="4" y2="16" />
          </svg>
        </button>
      </div>

      {isLoading && (
        <div className="detail-loading" role="status" aria-live="polite">
          <div className="spinner" aria-hidden="true" />
          <p>Loading details…</p>
        </div>
      )}

      {isError && (
        <div className="detail-error" role="alert">
          <p>Could not load submission details.</p>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => void refetch()}>
            Retry
          </button>
        </div>
      )}

      {sub && (
        <div className="detail-panel__body">
          {/* Review signals — shown prominently because they're the reason for review */}
          {sub.reviewSignals.length > 0 && (
            <section aria-label="Review signals" className="detail-section detail-section--signals">
              <h3 className="detail-section__heading">
                Why this needs review
              </h3>
              <ReviewSignalsList signals={sub.reviewSignals} />
            </section>
          )}

          {sub.reviewReason && (
            <div className="detail-reason-tag">
              Reason: <strong>{labelForReason(sub.reviewReason)}</strong>
            </div>
          )}

          {/* Applicant */}
          <section aria-label="Applicant information" className="detail-section">
            <h3 className="detail-section__heading">Applicant</h3>
            <dl className="detail-grid">
              <Field label="Name" value={sub.applicant.name} missing={!sub.applicant.name} />
              <Field
                label="Email"
                value={sub.applicant.email}
                missing={!sub.applicant.email}
              />
              <Field label="Employee ID" value={sub.employee?.employeeId} missing={!sub.employee?.employeeId} />
              <Field
                label="Date of birth"
                value={formatDateShort(sub.employee?.dateOfBirth)}
                missing={!sub.employee?.dateOfBirth}
              />
              <Field label="Phone" value={sub.employee?.phone} missing={!sub.employee?.phone} />
              <Field
                label="Address"
                missing={!sub.employee?.address}
                value={
                  sub.employee?.address ? (
                    <>
                      {sub.employee.address.line1}
                      {sub.employee.address.line2 && <>, {sub.employee.address.line2}</>}
                      <br />
                      {sub.employee.address.city}, {sub.employee.address.state}{' '}
                      {sub.employee.address.postalCode}
                    </>
                  ) : undefined
                }
              />
            </dl>
          </section>

          {/* Employment */}
          <section aria-label="Employment information" className="detail-section">
            <h3 className="detail-section__heading">Employment</h3>
            <dl className="detail-grid">
              <Field
                label="Status"
                value={
                  <span
                    className={
                      sub.employment?.employmentStatus === 'TERMINATED'
                        ? 'value--warning'
                        : undefined
                    }
                  >
                    {sub.employment?.employmentStatus ?? '—'}
                  </span>
                }
                missing={!sub.employment?.employmentStatus}
              />
              <Field label="Occupation" value={sub.employment?.occupation} missing={!sub.employment?.occupation} />
              <Field label="Hire date" value={formatDateShort(sub.employment?.hireDate)} missing={!sub.employment?.hireDate} />
              {sub.employment?.terminationDate && (
                <Field
                  label="Termination date"
                  value={
                    <span className="value--warning">
                      {formatDateShort(sub.employment.terminationDate)}
                    </span>
                  }
                />
              )}
              <Field
                label="Annual salary"
                value={formatCurrency(sub.employment?.annualSalaryCents)}
                missing={sub.employment?.annualSalaryCents == null}
              />
              <Field label="Hours/week" value={sub.employment?.hoursPerWeek} missing={sub.employment?.hoursPerWeek == null} />
              <Field label="Employer group" value={sub.group?.name} missing={!sub.group} />
            </dl>
          </section>

          {/* Election */}
          <section aria-label="Coverage election" className="detail-section">
            <h3 className="detail-section__heading">Election</h3>
            <dl className="detail-grid">
              <Field label="Plan" value={sub.election?.planName} missing={!sub.election?.planName} />
              <Field label="Product" value={sub.product} />
              <Field
                label="Requested coverage"
                value={formatCurrency(sub.election?.requestedCoverageCents ?? sub.coverageAmountCents)}
                missing={
                  sub.election?.requestedCoverageCents == null &&
                  sub.coverageAmountCents == null
                }
              />
              <Field label="Beneficiaries" value={sub.election?.beneficiaryCount} missing={sub.election?.beneficiaryCount == null} />
              <Field
                label="Tobacco use"
                value={
                  sub.election?.tobaccoUse === null
                    ? <span className="missing">Not answered</span>
                    : sub.election?.tobaccoUse
                    ? 'Yes'
                    : 'No'
                }
                missing={sub.election == null}
              />
              <Field label="Effective date" value={formatDateShort(sub.effectiveDate)} missing={!sub.effectiveDate} />
              <Field label="Submitted" value={formatDate(sub.submittedAt)} missing={!sub.submittedAt} />
            </dl>
          </section>

          {/* Existing coverage */}
          {sub.existingCoverage ? (
            <section aria-label="Existing coverage" className="detail-section">
              <h3 className="detail-section__heading">Existing Coverage</h3>
              <dl className="detail-grid">
                <Field label="Amount" value={formatCurrency(sub.existingCoverage.coverageAmountCents)} />
                <Field label="Effective" value={formatDateShort(sub.existingCoverage.effectiveDate)} />
                <Field label="Policy number" value={sub.existingCoverage.policyNumber} />
              </dl>
            </section>
          ) : null}

          {/* Review actions */}
          <ReviewActions
            submission={sub}
            filters={filters}
            onDecided={onDecided}
          />
        </div>
      )}
    </aside>
  );
}
