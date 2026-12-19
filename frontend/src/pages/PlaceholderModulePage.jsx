function PlaceholderModulePage({ title, description }) {
  return (
    <div className="card shadow-sm border-0">
      <div className="card-body p-4">
        <h2 className="h5 mb-2">{title}</h2>
        <p className="text-muted mb-0">{description}</p>
      </div>
    </div>
  );
}

export default PlaceholderModulePage;
