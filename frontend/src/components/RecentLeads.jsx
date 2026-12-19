import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Eye, Users } from 'lucide-react';
import EmptyState from './EmptyState';
import SkeletonLoader from './SkeletonLoader';
import StatusBadge from './StatusBadge';

function RecentLeads({ leads = [], loading = false }) {
  return (
    <div className="dashboard-card h-100">
      <div className="dashboard-card-header">
        <div className="d-flex align-items-center gap-2">
          <Clock size={18} className="text-primary" />
          <h2 className="dashboard-card-title">Recent Leads</h2>
        </div>
        <Link
          to="/leads"
          className="btn btn-sm btn-light border d-inline-flex align-items-center gap-1"
        >
          <span>View All</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      <div>
        {loading ? (
          <div className="p-3">
            <SkeletonLoader rows={5} height={28} />
          </div>
        ) : leads.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No leads yet"
            description="Create your first lead to start tracking your pipeline."
            action={
              <Link to="/leads/new" className="btn btn-sm gradient-button">
                Create Lead
              </Link>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="table modern-table align-middle">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Phone</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id}>
                    <td className="fw-semibold">{lead.name}</td>
                    <td className="text-secondary">
                      {lead.country_code} {lead.phone}
                    </td>
                    <td>{lead.source_name || '—'}</td>
                    <td>
                      <StatusBadge status={lead.status_name} />
                    </td>
                    <td className="text-muted small">
                      {lead.created_at ? lead.created_at.slice(0, 10) : '—'}
                    </td>
                    <td className="text-end">
                      <Link
                        to={`/leads/${lead.id}`}
                        className="btn btn-sm btn-light border d-inline-flex align-items-center gap-1"
                        title="View lead"
                      >
                        <Eye size={14} />
                        <span>View</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default RecentLeads;
