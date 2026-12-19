function Loader({ label = 'Loading...' }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted">
      <div
        className="spinner-border text-primary mb-2"
        role="status"
        style={{ width: '1.75rem', height: '1.75rem' }}
      >
        <span className="visually-hidden">{label}</span>
      </div>
      <span className="small">{label}</span>
    </div>
  );
}

export default Loader;
