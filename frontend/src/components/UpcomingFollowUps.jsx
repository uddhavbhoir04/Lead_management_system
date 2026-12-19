import { Link } from 'react-router-dom';
import { Calendar, CalendarCheck, Eye } from 'lucide-react';
import EmptyState from './EmptyState';
import SkeletonLoader from './SkeletonLoader';
import StatusBadge from './StatusBadge';

function UpcomingFollowUps({ followUps = [], loading = false }) {
  return (
    <div className="dashboard-card h-100">
      <div className="dashboard-card-header">
        <div className="d-flex align-items-center gap-2">
          <CalendarCheck size={18} className="text-primary" />
          <h2 className="dashboard-card-title">Upcoming Follow-ups</h2>
        </div>
      </div>
      <div className="p-3">
        {loading ? (
          <SkeletonLoader rows={4} height={46} />
        ) : followUps.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No upcoming follow-ups"
            description="Scheduled follow-ups with future dates will appear here."
          />
        ) : (
          <div className="d-flex flex-column gap-2">
            {followUps.map((item) => (
              <div
                key={item.id}
                className="border rounded-3 p-3 bg-white d-flex flex-column gap-2"
              >
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <div>
                    <div className="fw-semibold text-dark">{item.lead_name}</div>
                    <div className="small text-muted d-flex align-items-center gap-1 mt-1">
                      <Calendar size={13} />
                      <span>{item.next_interaction_date}</span>
                    </div>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <span className="badge rounded-pill text-bg-light border text-dark">
                      {item.type}
                    </span>
                    <StatusBadge status={item.status_name} />
                  </div>
                </div>

                <div className="d-flex justify-content-between align-items-center gap-2 pt-1 border-top">
                  <span className="small text-secondary text-truncate">
                    {item.message}
                  </span>
                  <Link
                    to={`/leads/${item.lead_id}`}
                    className="btn btn-sm btn-light border d-inline-flex align-items-center gap-1 flex-shrink-0"
                  >
                    <Eye size={13} />
                    <span>View</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default UpcomingFollowUps;
