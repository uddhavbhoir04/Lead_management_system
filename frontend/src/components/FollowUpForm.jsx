import { useState } from 'react';
import { Send } from 'lucide-react';

const FOLLOW_UP_TYPES = ['Call', 'Meeting', 'Email', 'Site Visit', 'Other'];

function FollowUpForm({
  currentStatusId,
  statuses = [],
  submitting = false,
  fieldErrors = {},
  onSubmit,
}) {
  const [statusId, setStatusId] = useState(
    currentStatusId ? String(currentStatusId) : ''
  );
  const [type, setType] = useState('Call');
  const [message, setMessage] = useState('');
  const [nextInteractionDate, setNextInteractionDate] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    const ok = await onSubmit({
      status_id: Number(statusId),
      type,
      message: message.trim(),
      next_interaction_date: nextInteractionDate || null,
    });

    if (ok) {
      setMessage('');
      setNextInteractionDate('');
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="row g-3">
        <div className="col-sm-6">
          <label htmlFor="followUpType" className="form-label">
            Follow-up Type <span className="text-danger">*</span>
          </label>
          <select
            id="followUpType"
            className={`form-select ${fieldErrors.type ? 'is-invalid' : ''}`}
            value={type}
            onChange={(e) => setType(e.target.value)}
            required
          >
            {FOLLOW_UP_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          {fieldErrors.type && (
            <div className="invalid-feedback">{fieldErrors.type}</div>
          )}
        </div>

        <div className="col-sm-6">
          <label htmlFor="followUpStatus" className="form-label">
            Status <span className="text-danger">*</span>
          </label>
          <select
            id="followUpStatus"
            className={`form-select ${fieldErrors.status_id ? 'is-invalid' : ''}`}
            value={statusId}
            onChange={(e) => setStatusId(e.target.value)}
            required
          >
            <option value="">Select status...</option>
            {statuses.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </select>
          {fieldErrors.status_id && (
            <div className="invalid-feedback">{fieldErrors.status_id}</div>
          )}
        </div>

        <div className="col-12">
          <label htmlFor="followUpMessage" className="form-label">
            Message <span className="text-danger">*</span>
          </label>
          <textarea
            id="followUpMessage"
            rows="3"
            className={`form-control ${fieldErrors.message ? 'is-invalid' : ''}`}
            placeholder="Summarize the call, meeting, or next steps..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
          ></textarea>
          {fieldErrors.message && (
            <div className="invalid-feedback">{fieldErrors.message}</div>
          )}
        </div>

        <div className="col-12">
          <label htmlFor="nextInteractionDate" className="form-label">
            Next Interaction Date <span className="text-muted small">(optional)</span>
          </label>
          <input
            type="datetime-local"
            id="nextInteractionDate"
            className={`form-control ${
              fieldErrors.next_interaction_date ? 'is-invalid' : ''
            }`}
            value={nextInteractionDate}
            onChange={(e) => setNextInteractionDate(e.target.value)}
          />
          {fieldErrors.next_interaction_date && (
            <div className="invalid-feedback">
              {fieldErrors.next_interaction_date}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3">
        <button
          type="submit"
          className="btn gradient-button d-inline-flex align-items-center gap-2 px-4"
          disabled={submitting}
        >
          {submitting ? (
            <>
              <span className="spinner-border spinner-border-sm" role="status"></span>
              <span>Submitting...</span>
            </>
          ) : (
            <>
              <Send size={15} />
              <span>Submit Follow-up</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

export default FollowUpForm;
