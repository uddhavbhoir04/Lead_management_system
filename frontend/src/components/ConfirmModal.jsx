import { AlertTriangle } from 'lucide-react';

function ConfirmModal({
  show,
  title,
  message,
  confirmLabel = 'Confirm',
  confirmVariant = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}) {
  if (!show) {
    return null;
  }

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      role="dialog"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)' }}
    >
      <div className="modal-dialog modal-dialog-centered" role="document">
        <div className="modal-content border-0 shadow">
          <div className="modal-header border-bottom">
            <div className="d-flex align-items-center gap-2">
              <span
                className="pastel-icon-box"
                style={{
                  width: '34px',
                  height: '34px',
                  backgroundColor: '#FEE2E2',
                  color: '#EF4444',
                }}
              >
                <AlertTriangle size={18} />
              </span>
              <h5 className="modal-title fs-6 fw-semibold mb-0">{title}</h5>
            </div>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={onCancel}
              disabled={busy}
            ></button>
          </div>
          <div className="modal-body py-3">
            <p className="mb-0 text-secondary">{message}</p>
          </div>
          <div className="modal-footer border-top">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm px-3"
              onClick={onCancel}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="button"
              className={`btn btn-${confirmVariant} btn-sm px-3`}
              onClick={onConfirm}
              disabled={busy}
            >
              {busy ? 'Please wait...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;
