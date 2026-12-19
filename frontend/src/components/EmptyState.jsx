import { Inbox } from 'lucide-react';

function EmptyState({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'There is nothing to display here yet.',
  action = null,
}) {
  return (
    <div className="text-center py-5 px-3">
      <div
        className="pastel-icon-box mx-auto mb-3"
        style={{ backgroundColor: '#EEF2FF', color: '#6366F1' }}
      >
        <Icon size={20} />
      </div>
      <h6 className="fw-semibold mb-1">{title}</h6>
      <p className="text-muted small mb-3">{description}</p>
      {action}
    </div>
  );
}

export default EmptyState;
