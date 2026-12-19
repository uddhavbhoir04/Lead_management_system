import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  Layers,
  PhoneCall,
  Plus,
  Sparkles,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import ErrorMessage from '../components/ErrorMessage';
import RecentLeads from '../components/RecentLeads';
import SkeletonLoader from '../components/SkeletonLoader';
import StatCard from '../components/StatCard';
import StatusChart from '../components/StatusChart';
import UpcomingFollowUps from '../components/UpcomingFollowUps';
import { useAuth } from '../context/AuthContext';
import { getDashboard } from '../services/api';

function getStatusCount(statusCounts, statusName) {
  const match = statusCounts.find(
    (s) => String(s.name).toLowerCase() === statusName.toLowerCase()
  );
  return match ? Number(match.lead_count || 0) : 0;
}

function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isMounted = true;

    getDashboard()
      .then((res) => {
        if (!isMounted) return;
        setDashboard(res?.data || null);
      })
      .catch((error) => {
        if (!isMounted) return;
        setErrorMessage(
          error.forbiddenMessage ||
            error.response?.data?.message ||
            'Failed to load dashboard statistics.'
        );
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const summary = dashboard?.summary || {
    total_leads: 0,
    converted_leads: 0,
    conversion_rate: 0,
  };
  const statusCounts = dashboard?.status_counts || [];
  const sourceCounts = dashboard?.source_counts || [];
  const recentLeads = dashboard?.recent_leads || [];
  const upcomingFollowUps = dashboard?.upcoming_followups || [];

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="container-fluid px-0">
      {/* Welcome Banner */}
      <div className="welcome-banner mb-4">
        <div className="welcome-deco-circle circle-1"></div>
        <div className="welcome-deco-circle circle-2"></div>
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 position-relative">
          <div>
            <div className="small fw-medium text-primary mb-1">{todayFormatted}</div>
            <h1 className="h4 fw-bold mb-1">
              Welcome back, {user?.name || 'there'}
            </h1>
            <p className="text-secondary small mb-0">
              Here is an overview of your active leads, conversion progress, and
              upcoming follow-ups.
            </p>
          </div>
          <Link
            to="/leads/new"
            className="btn gradient-button d-inline-flex align-items-center gap-2 align-self-start align-self-md-center"
          >
            <Plus size={16} />
            <span>Create Lead</span>
          </Link>
        </div>
      </div>

      <ErrorMessage
        message={errorMessage}
        onDismiss={() => setErrorMessage('')}
      />

      {/* 6 Statistics Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-4 col-xl-2">
          <StatCard
            title="Total Leads"
            value={summary.total_leads}
            icon={Users}
            iconBg="#EEF2FF"
            iconColor="#6366F1"
            loading={loading}
          />
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <StatCard
            title="New Leads"
            value={getStatusCount(statusCounts, 'New')}
            icon={Sparkles}
            iconBg="#EEF2FF"
            iconColor="#4338CA"
            loading={loading}
          />
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <StatCard
            title="Contacted"
            value={getStatusCount(statusCounts, 'Contacted')}
            icon={PhoneCall}
            iconBg="#DBEAFE"
            iconColor="#1D4ED8"
            loading={loading}
          />
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <StatCard
            title="Interested"
            value={getStatusCount(statusCounts, 'Interested')}
            icon={Star}
            iconBg="#FEF3C7"
            iconColor="#92400E"
            loading={loading}
          />
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <StatCard
            title="Follow-up"
            value={getStatusCount(statusCounts, 'Follow-up')}
            icon={CalendarClock}
            iconBg="#FFEDD5"
            iconColor="#C2410C"
            loading={loading}
          />
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <StatCard
            title="Converted"
            value={summary.converted_leads}
            icon={CheckCircle2}
            iconBg="#D1FAE5"
            iconColor="#047857"
            loading={loading}
          />
        </div>
      </div>

      {/* Analytics Row */}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <StatusChart
            statusCounts={statusCounts}
            totalLeads={summary.total_leads}
            loading={loading}
          />
        </div>

        <div className="col-lg-5 d-flex flex-column gap-4">
          {/* Conversion Rate Card */}
          <div
            className="dashboard-card p-3"
            style={{ background: 'var(--lf-grad-success)', borderColor: '#A7F3D0' }}
          >
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <div className="small fw-semibold text-success-emphasis mb-1">
                  Conversion Rate
                </div>
                {loading ? (
                  <span
                    className="skeleton-box"
                    style={{ width: '80px', height: '32px' }}
                  ></span>
                ) : (
                  <div className="stat-value" style={{ color: '#047857' }}>
                    {summary.conversion_rate}%
                  </div>
                )}
                <div className="small text-success-emphasis mt-1">
                  {summary.converted_leads} of {summary.total_leads} leads converted
                </div>
              </div>
              <div
                className="pastel-icon-box"
                style={{ backgroundColor: '#FFFFFF', color: '#10B981' }}
              >
                <TrendingUp size={22} />
              </div>
            </div>
          </div>

          {/* Source Distribution */}
          <div className="dashboard-card flex-grow-1">
            <div className="dashboard-card-header">
              <div className="d-flex align-items-center gap-2">
                <Layers size={18} className="text-primary" />
                <h2 className="dashboard-card-title">Source Distribution</h2>
              </div>
            </div>
            <div className="p-3">
              {loading ? (
                <SkeletonLoader rows={3} height={24} />
              ) : sourceCounts.length === 0 ? (
                <p className="text-muted small mb-0">No sources configured.</p>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {sourceCounts.map((src) => {
                    const count = Number(src.lead_count || 0);
                    const pct =
                      summary.total_leads > 0
                        ? Math.round((count / summary.total_leads) * 100)
                        : 0;
                    return (
                      <div key={src.id}>
                        <div className="d-flex justify-content-between small mb-1">
                          <span className="fw-semibold text-dark">{src.name}</span>
                          <span className="text-muted">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div
                          className="progress"
                          style={{ height: '8px', backgroundColor: '#F1F5F9' }}
                        >
                          <div
                            className="progress-bar"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: '#60A5FA',
                              borderRadius: '999px',
                            }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Leads & Upcoming Follow-ups */}
      <div className="row g-4">
        <div className="col-lg-7">
          <RecentLeads leads={recentLeads} loading={loading} />
        </div>
        <div className="col-lg-5">
          <UpcomingFollowUps followUps={upcomingFollowUps} loading={loading} />
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;
