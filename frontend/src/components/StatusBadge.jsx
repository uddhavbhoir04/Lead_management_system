const STATUS_CLASS_MAP = {
  new: 'status-new',
  contacted: 'status-contacted',
  interested: 'status-interested',
  'follow-up': 'status-follow-up',
  converted: 'status-converted',
  'not interested': 'status-not-interested',
};

function StatusBadge({ status }) {
  const label = status || 'Unknown';
  const normalized = String(label).trim().toLowerCase();
  const variantClass = STATUS_CLASS_MAP[normalized] || 'status-custom';

  return <span className={`status-badge ${variantClass}`}>{label}</span>;
}

export default StatusBadge;
