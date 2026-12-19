import { BarChart3 } from 'lucide-react';
import EmptyState from './EmptyState';
import SkeletonLoader from './SkeletonLoader';

const BAR_COLORS = {
  new: '#6366F1',
  contacted: '#60A5FA',
  interested: '#F59E0B',
  'follow-up': '#FB923C',
  converted: '#10B981',
  'not interested': '#EF4444',
};

function StatusChart({ statusCounts = [], totalLeads = 0, loading = false }) {
  return (
    <div className="dashboard-card h-100">
      <div className="dashboard-card-header">
        <div className="d-flex align-items-center gap-2">
          <BarChart3 size={18} className="text-primary" />
          <h2 className="dashboard-card-title">Status Distribution</h2>
        </div>
        <span className="small text-muted">{totalLeads} total</span>
      </div>
      <div className="p-3">
        {loading ? (
          <SkeletonLoader rows={5} height={24} />
        ) : statusCounts.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="No status data"
            description="Status analytics will appear once statuses are configured."
          />
        ) : (
          <div className="d-flex flex-column gap-3">
            {statusCounts.map((item) => {
              const count = Number(item.lead_count || 0);
              const percentage =
                totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0;
              const barColor =
                BAR_COLORS[String(item.name).toLowerCase()] || '#64748B';

              return (
                <div key={item.id}>
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="fw-semibold text-dark">{item.name}</span>
                    <span className="text-muted">
                      {count} ({percentage}%)
                    </span>
                  </div>
                  <div
                    className="progress"
                    style={{ height: '9px', backgroundColor: '#F1F5F9' }}
                  >
                    <div
                      className="progress-bar"
                      role="progressbar"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: barColor,
                        borderRadius: '999px',
                      }}
                      aria-valuenow={percentage}
                      aria-valuemin="0"
                      aria-valuemax="100"
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default StatusChart;
