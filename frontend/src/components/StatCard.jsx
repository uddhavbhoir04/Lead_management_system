function StatCard({
  title,
  value,
  icon: Icon,
  iconBg = '#EEF2FF',
  iconColor = '#6366F1',
  loading = false,
}) {
  return (
    <div className="dashboard-card is-interactive p-3 h-100">
      <div className="d-flex align-items-start justify-content-between gap-2">
        <div>
          <div className="small text-muted fw-medium mb-2">{title}</div>
          {loading ? (
            <span
              className="skeleton-box"
              style={{ width: '64px', height: '32px' }}
            ></span>
          ) : (
            <div className="stat-value">{value}</div>
          )}
        </div>
        {Icon && (
          <div
            className="pastel-icon-box"
            style={{ backgroundColor: iconBg, color: iconColor }}
          >
            <Icon size={20} />
          </div>
        )}
      </div>
    </div>
  );
}

export default StatCard;
