import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function RoleRoute({ allowedRoles = [] }) {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div className="container py-4">
        <div className="dashboard-card p-4 border-danger-subtle">
          <div className="d-flex align-items-start gap-3">
            <span
              className="pastel-icon-box"
              style={{ backgroundColor: '#FEE2E2', color: '#EF4444' }}
            >
              <ShieldAlert size={20} />
            </span>
            <div>
              <h4 className="h6 fw-semibold mb-1 text-danger">
                403 — Access Denied
              </h4>
              <p className="text-secondary small mb-3">
                Your current role (<strong>{user?.role || 'unknown'}</strong>)
                does not have permission to view this page. Required role:{' '}
                <strong>{allowedRoles.join(', ')}</strong>.
              </p>
              <Link
                to="/dashboard"
                className="btn btn-light border btn-sm d-inline-flex align-items-center gap-1"
              >
                <ArrowLeft size={14} />
                <span>Return to Dashboard</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
}

export default RoleRoute;
