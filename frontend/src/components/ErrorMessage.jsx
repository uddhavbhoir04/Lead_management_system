import { AlertCircle } from 'lucide-react';

function ErrorMessage({ message, onDismiss }) {
  if (!message) {
    return null;
  }

  return (
    <div
      className="alert alert-danger d-flex align-items-center justify-content-between gap-2 py-2 px-3 mb-3"
      role="alert"
    >
      <div className="d-flex align-items-center gap-2 small">
        <AlertCircle size={16} className="flex-shrink-0" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          className="btn-close btn-sm"
          aria-label="Close"
          onClick={onDismiss}
        ></button>
      )}
    </div>
  );
}

export default ErrorMessage;
