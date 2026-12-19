import { useState } from 'react';
import { Save } from 'lucide-react';

function LeadForm({
  initialValues = {},
  sources = [],
  statuses = [],
  isEdit = false,
  submitting = false,
  fieldErrors = {},
  onSubmit,
  onCancel,
}) {
  const [name, setName] = useState(initialValues.name || '');
  const [countryCode, setCountryCode] = useState(initialValues.country_code || '+91');
  const [phone, setPhone] = useState(initialValues.phone || '');
  const [sourceId, setSourceId] = useState(
    initialValues.source_id ? String(initialValues.source_id) : ''
  );
  const [statusId, setStatusId] = useState(
    initialValues.status_id ? String(initialValues.status_id) : ''
  );

  function handleSubmit(event) {
    event.preventDefault();

    const payload = {
      name: name.trim(),
      country_code: countryCode.trim(),
      phone: phone.trim(),
      source_id: Number(sourceId),
    };

    if (!isEdit) {
      payload.status_id = Number(statusId);
    }

    onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="row g-3">
        <div className="col-md-6">
          <label htmlFor="leadName" className="form-label">
            Lead Name <span className="text-danger">*</span>
          </label>
          <input
            type="text"
            id="leadName"
            className={`form-control ${fieldErrors.name ? 'is-invalid' : ''}`}
            placeholder="e.g. Aarav Mehta"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          {fieldErrors.name && (
            <div className="invalid-feedback">{fieldErrors.name}</div>
          )}
        </div>

        <div className="col-md-6">
          <div className="row g-2">
            <div className="col-4">
              <label htmlFor="countryCode" className="form-label">
                Code <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                id="countryCode"
                className={`form-control ${fieldErrors.country_code ? 'is-invalid' : ''}`}
                placeholder="+91"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                required
              />
              {fieldErrors.country_code && (
                <div className="invalid-feedback">{fieldErrors.country_code}</div>
              )}
            </div>
            <div className="col-8">
              <label htmlFor="leadPhone" className="form-label">
                Phone Number <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                id="leadPhone"
                className={`form-control ${fieldErrors.phone ? 'is-invalid' : ''}`}
                placeholder="9811001001"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
              {fieldErrors.phone && (
                <div className="invalid-feedback">{fieldErrors.phone}</div>
              )}
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <label htmlFor="leadSource" className="form-label">
            Source <span className="text-danger">*</span>
          </label>
          <select
            id="leadSource"
            className={`form-select ${fieldErrors.source_id ? 'is-invalid' : ''}`}
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
            required
          >
            <option value="">Select source...</option>
            {sources.map((src) => (
              <option key={src.id} value={src.id}>
                {src.name}
              </option>
            ))}
          </select>
          {fieldErrors.source_id && (
            <div className="invalid-feedback">{fieldErrors.source_id}</div>
          )}
        </div>

        <div className="col-md-6">
          <label htmlFor="leadStatus" className="form-label">
            Status {!isEdit && <span className="text-danger">*</span>}
          </label>
          {isEdit ? (
            <>
              <input
                type="text"
                id="leadStatus"
                className="form-control bg-light"
                value={initialValues.status_name || ''}
                disabled
              />
              <div className="form-text">
                Status changes are recorded via follow-ups on the Lead Details page.
              </div>
            </>
          ) : (
            <>
              <select
                id="leadStatus"
                className={`form-select ${fieldErrors.status_id ? 'is-invalid' : ''}`}
                value={statusId}
                onChange={(e) => setStatusId(e.target.value)}
                required
              >
                <option value="">Select initial status...</option>
                {statuses.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
              {fieldErrors.status_id && (
                <div className="invalid-feedback">{fieldErrors.status_id}</div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="d-flex gap-2 mt-4 pt-3 border-top">
        <button
          type="submit"
          className="btn gradient-button d-inline-flex align-items-center gap-2 px-4"
          disabled={submitting}
        >
          {submitting ? (
            <>
              <span className="spinner-border spinner-border-sm" role="status"></span>
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save size={15} />
              <span>{isEdit ? 'Update Lead' : 'Save Lead'}</span>
            </>
          )}
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary px-4"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default LeadForm;
