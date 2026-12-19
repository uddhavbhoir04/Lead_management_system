import {
  ArrowRight,
  Calendar,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  User,
  Users,
} from 'lucide-react';
import EmptyState from './EmptyState';
import StatusBadge from './StatusBadge';

const TYPE_STYLES = {
  Call: { icon: Phone, bg: '#DBEAFE', color: '#1D4ED8' },
  Meeting: { icon: Users, bg: '#EEF2FF', color: '#4338CA' },
  Email: { icon: Mail, bg: '#D1FAE5', color: '#047857' },
  'Site Visit': { icon: MapPin, bg: '#FFEDD5', color: '#C2410C' },
  Other: { icon: MessageSquare, bg: '#F1F5F9', color: '#475569' },
};

function HistoryTimeline({ history = [] }) {
  if (history.length === 0) {
    return (
      <EmptyState
        icon={Clock}
        title="No activity history yet"
        description="Follow-ups and status changes will appear here chronologically."
      />
    );
  }

  return (
    <div className="timeline-list">
      {history.map((item) => {
        const typeStyle = TYPE_STYLES[item.type] || TYPE_STYLES.Other;
        const Icon = typeStyle.icon;
        const statusChanged =
          Number(item.old_status_id) !== Number(item.new_status_id);

        return (
          <div key={item.id} className="timeline-item">
            <span
              className="timeline-icon"
              style={{ backgroundColor: typeStyle.bg, color: typeStyle.color }}
              title={item.type}
            >
              <Icon size={14} />
            </span>

            <div className="timeline-card">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <span className="fw-semibold small text-dark">{item.type}</span>
                  {statusChanged ? (
                    <span className="d-inline-flex align-items-center gap-1">
                      <StatusBadge status={item.old_status_name} />
                      <ArrowRight size={13} className="text-muted" />
                      <StatusBadge status={item.new_status_name} />
                    </span>
                  ) : (
                    <StatusBadge status={item.new_status_name} />
                  )}
                </div>
                <span className="text-muted" style={{ fontSize: '12px' }}>
                  {item.created_at}
                </span>
              </div>

              <p className="mb-2 text-dark">{item.message}</p>

              <div className="d-flex flex-wrap gap-3 text-muted" style={{ fontSize: '12px' }}>
                <span className="d-inline-flex align-items-center gap-1">
                  <User size={12} />
                  <span>{item.created_by_name || 'System'}</span>
                </span>
                {item.next_interaction_date && (
                  <span className="d-inline-flex align-items-center gap-1 text-primary fw-medium">
                    <Calendar size={12} />
                    <span>Next: {item.next_interaction_date}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default HistoryTimeline;
