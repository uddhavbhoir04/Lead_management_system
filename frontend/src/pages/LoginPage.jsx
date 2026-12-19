import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Sparkles, TrendingUp, Users } from 'lucide-react';
import ErrorMessage from '../components/ErrorMessage';
import { useAuth } from '../context/AuthContext';

function LoginPage() {
  const { isAuthenticated, login, authNotice, clearAuthNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const redirectTo = location.state?.from?.pathname || '/dashboard';

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    clearAuthNotice();

    const errors = {};
    if (!email.trim()) {
      errors.email = 'Email address is required.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      await login(email.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          'Unable to sign in. Please check your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-split">
      {/* Left Decorative Hero (hidden on mobile) */}
      <div className="login-hero">
        <div className="d-flex align-items-center gap-2">
          <span className="lf-brand-mark">
            <Sparkles size={18} />
          </span>
          <span className="fs-5 fw-bold text-dark">LeadFlow</span>
        </div>

        <div className="my-4">
          <h1 className="fw-bold mb-3" style={{ fontSize: '32px', maxWidth: '460px' }}>
            Manage relationships. Convert opportunities.
          </h1>
          <p className="text-secondary mb-4" style={{ maxWidth: '430px' }}>
            Capture inbound leads, track every follow-up conversation, and keep your
            sales pipeline organized in one clean workspace.
          </p>

          {/* CSS CRM Illustration Card */}
          <div className="login-hero-mockup">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="small fw-semibold text-dark">Pipeline Snapshot</span>
              <span className="status-badge status-converted">Live Sync</span>
            </div>
            <div className="row g-2 mb-3">
              <div className="col-6">
                <div className="p-2 rounded border bg-white">
                  <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '12px' }}>
                    <Users size={14} className="text-primary" />
                    <span>Active Leads</span>
                  </div>
                  <div className="fs-5 fw-bold text-dark mt-1">128</div>
                </div>
              </div>
              <div className="col-6">
                <div className="p-2 rounded border bg-white">
                  <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '12px' }}>
                    <TrendingUp size={14} className="text-success" />
                    <span>Conversion</span>
                  </div>
                  <div className="fs-5 fw-bold text-dark mt-1">24.8%</div>
                </div>
              </div>
            </div>
            <div className="d-flex align-items-center gap-2 p-2 rounded bg-light border">
              <CheckCircle2 size={16} className="text-success flex-shrink-0" />
              <span className="small text-secondary">
                Follow-up history &amp; role-based team access built in.
              </span>
            </div>
          </div>
        </div>

        <div className="small text-secondary">
          LeadFlow CRM &middot; Technical Interview Edition
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="login-form-panel">
        <div className="login-form-box">
          <div className="d-flex align-items-center gap-2 mb-4 d-lg-none">
            <span className="lf-brand-mark">
              <Sparkles size={18} />
            </span>
            <span className="fs-5 fw-bold text-dark">LeadFlow</span>
          </div>

          <h2 className="fw-bold mb-1" style={{ fontSize: '26px' }}>
            Welcome back
          </h2>
          <p className="text-muted mb-4">
            Sign in to your LeadFlow account to continue.
          </p>

          {authNotice && (
            <div className="alert alert-warning small py-2 px-3" role="alert">
              {authNotice}
            </div>
          )}

          <ErrorMessage
            message={errorMessage}
            onDismiss={() => setErrorMessage('')}
          />

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="email" className="form-label">
                Email address <span className="text-danger">*</span>
              </label>
              <input
                type="email"
                id="email"
                className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
              {fieldErrors.email && (
                <div className="invalid-feedback">{fieldErrors.email}</div>
              )}
            </div>

            <div className="mb-4">
              <label htmlFor="password" className="form-label">
                Password <span className="text-danger">*</span>
              </label>
              <div className="input-group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                {fieldErrors.password && (
                  <div className="invalid-feedback">{fieldErrors.password}</div>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="btn gradient-button w-100 py-2 d-inline-flex align-items-center justify-content-center gap-2"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  ></span>
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
