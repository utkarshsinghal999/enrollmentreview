import { useRef, useState } from 'react';
import { ApiError } from '../api/client';
import { useDecision } from '../hooks/useDecision';
import type { Filters, SubmissionDetail } from '../types';

const NOTE_MAX = 500;

interface Props {
  submission: SubmissionDetail;
  filters: Filters;
  onDecided: (updated: SubmissionDetail) => void;
}

type DecisionType = 'APPROVE' | 'RETURN';

export function ReviewActions({ submission, filters, onDecided }: Props) {
  const [decision, setDecision] = useState<DecisionType | ''>('');
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');
  const noteRef = useRef<HTMLTextAreaElement>(null);

  const { mutate, isPending, isError, error, reset } = useDecision({
    submissionId: submission.id,
    filters,
    onSuccess: onDecided,
  });

  const isFinal =
    submission.status === 'APPROVED' || submission.status === 'RETURNED';

  if (isFinal) {
    const decided = submission.decision;
    return (
      <section className="review-actions review-actions--decided" aria-label="Decision recorded">
        <h3 className="review-actions__heading">Decision recorded</h3>
        <dl className="decided-summary">
          <div>
            <dt>Outcome</dt>
            <dd>{decided?.type === 'APPROVE' ? 'Approved' : 'Returned for correction'}</dd>
          </div>
          {decided?.note && (
            <div>
              <dt>Note</dt>
              <dd>{decided.note}</dd>
            </div>
          )}
          {decided?.reviewedBy && (
            <div>
              <dt>Reviewed by</dt>
              <dd>{decided.reviewedBy}</dd>
            </div>
          )}
        </dl>
      </section>
    );
  }

  function handleDecisionChange(next: DecisionType) {
    setDecision(next);
    setNoteError('');
    reset();
    if (next === 'RETURN') {
      // Shift focus to the note field once it renders.
      requestAnimationFrame(() => noteRef.current?.focus());
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!decision) return;

    if (decision === 'RETURN' && note.trim().length === 0) {
      setNoteError('A note is required when returning for correction.');
      noteRef.current?.focus();
      return;
    }

    if (decision === 'RETURN' && note.length > NOTE_MAX) {
      setNoteError(`Note must be ${NOTE_MAX} characters or fewer.`);
      noteRef.current?.focus();
      return;
    }

    setNoteError('');
    mutate({
      decision,
      ...(decision === 'RETURN' ? { note: note.trim() } : {}),
    });
  }

  // Surface a human-readable message for known error codes.
  function errorMessage(): string {
    if (!error) return '';
    if (error instanceof ApiError) {
      if (error.code === 'TEMPORARILY_UNAVAILABLE') {
        return 'The decision service is temporarily unavailable. Please try again.';
      }
      if (error.code === 'ALREADY_DECIDED') {
        return 'This submission was already decided.';
      }
      if (error.code === 'REVIEW_CONFLICT') {
        return 'Another reviewer recorded a decision first. The panel has been updated.';
      }
      return error.message;
    }
    return 'An unexpected error occurred. Please try again.';
  }

  const canRetry =
    isError &&
    error instanceof ApiError &&
    (error.code === 'TEMPORARILY_UNAVAILABLE' || error.status >= 500);

  return (
    <section className="review-actions" aria-label="Record a decision">
      <h3 className="review-actions__heading">Record decision</h3>

      <form onSubmit={handleSubmit} noValidate>
        <fieldset className="decision-options" disabled={isPending}>
          <legend className="visually-hidden">Decision</legend>

          <label className={`decision-option${decision === 'APPROVE' ? ' decision-option--selected' : ''}`}>
            <input
              type="radio"
              name="decision"
              value="APPROVE"
              checked={decision === 'APPROVE'}
              onChange={() => handleDecisionChange('APPROVE')}
            />
            <span className="decision-option__label">
              <span className="decision-option__icon" aria-hidden="true">✓</span>
              Approve
            </span>
          </label>

          <label className={`decision-option${decision === 'RETURN' ? ' decision-option--selected' : ''}`}>
            <input
              type="radio"
              name="decision"
              value="RETURN"
              checked={decision === 'RETURN'}
              onChange={() => handleDecisionChange('RETURN')}
            />
            <span className="decision-option__label">
              <span className="decision-option__icon" aria-hidden="true">↩</span>
              Return for correction
            </span>
          </label>
        </fieldset>

        {decision === 'RETURN' && (
          <div className="note-field">
            <label htmlFor="decision-note" className="note-field__label">
              Note{' '}
              <span className="note-field__required" aria-hidden="true">*</span>
              <span className="visually-hidden">(required)</span>
            </label>
            <textarea
              id="decision-note"
              ref={noteRef}
              className={`input note-field__textarea${noteError ? ' input--error' : ''}`}
              rows={4}
              maxLength={NOTE_MAX + 1}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (noteError) setNoteError('');
                reset();
              }}
              aria-describedby={noteError ? 'note-error' : 'note-hint'}
              aria-required="true"
              aria-invalid={noteError ? 'true' : undefined}
              placeholder="Explain what needs to be corrected…"
              disabled={isPending}
            />
            <div className="note-field__footer">
              {noteError ? (
                <span id="note-error" className="field-error" role="alert">
                  {noteError}
                </span>
              ) : (
                <span id="note-hint" className="note-field__hint">
                  Required. Plain text only.
                </span>
              )}
              <span
                className={`note-field__count${note.length > NOTE_MAX ? ' note-field__count--over' : ''}`}
                aria-live="polite"
                aria-label={`${note.length} of ${NOTE_MAX} characters`}
              >
                {note.length}/{NOTE_MAX}
              </span>
            </div>
          </div>
        )}

        {isError && (
          <div className="decision-error" role="alert" aria-live="assertive">
            <p>{errorMessage()}</p>
            {canRetry && (
              <button
                type="submit"
                className="btn btn--primary btn--sm"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {decision && !isError && (
          <button
            type="submit"
            className="btn btn--primary"
            disabled={isPending || !decision}
            aria-busy={isPending}
          >
            {isPending ? (
              <>
                <span className="spinner spinner--sm" aria-hidden="true" />
                Saving…
              </>
            ) : decision === 'APPROVE' ? (
              'Confirm approval'
            ) : (
              'Confirm return'
            )}
          </button>
        )}
      </form>
    </section>
  );
}
