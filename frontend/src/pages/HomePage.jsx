import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { checkApiHealth } from '../services/api';

function HomePage() {
  const [status, setStatus] = useState('loading'); // 'loading' | 'connected' | 'error'
  const [healthData, setHealthData] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  async function loadHealth() {
    try {
      const data = await checkApiHealth();
      setHealthData(data);
      setStatus('connected');
    } catch (error) {
      setHealthData(null);
      setStatus('error');
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          'Unable to reach the CodeIgniter 4 backend.'
      );
    }
  }

  function handleRetry() {
    setStatus('loading');
    setErrorMessage('');
    loadHealth();
  }

  useEffect(() => {
    let isMounted = true;

    checkApiHealth()
      .then((data) => {
        if (isMounted) {
          setHealthData(data);
          setStatus('connected');
        }
      })
      .catch((error) => {
        if (isMounted) {
          setHealthData(null);
          setStatus('error');
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              'Unable to reach the CodeIgniter 4 backend.'
          );
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <div className="card shadow-sm">
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-3">
                <i className="bi bi-people-fill fs-3 text-primary me-2"></i>
                <h1 className="h4 mb-0">Lead Management System</h1>
              </div>

              <p className="text-muted">
                Phase 1 setup check: verifying connection between React (port 5173)
                and CodeIgniter 4 REST API (port 8080).
              </p>

              <div className="border rounded p-3 mb-3 bg-light">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="fw-semibold">
                    <i className="bi bi-heart-pulse me-2"></i>
                    Backend API Health
                  </span>
                  {status === 'loading' && (
                    <span className="badge text-bg-secondary">Checking...</span>
                  )}
                  {status === 'connected' && (
                    <span className="badge text-bg-success">Connected</span>
                  )}
                  {status === 'error' && (
                    <span className="badge text-bg-danger">Disconnected</span>
                  )}
                </div>

                {status === 'loading' && (
                  <p className="mb-0 text-muted small">
                    Calling <code>GET /api/health</code>...
                  </p>
                )}

                {status === 'connected' && (
                  <pre className="mb-0 small bg-white p-2 border rounded">
                    {JSON.stringify(healthData, null, 2)}
                  </pre>
                )}

                {status === 'error' && (
                  <div className="text-danger small">
                    <i className="bi bi-exclamation-triangle me-1"></i>
                    {errorMessage}
                  </div>
                )}
              </div>

              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-outline-primary"
                  onClick={handleRetry}
                  disabled={status === 'loading'}
                >
                  <i className="bi bi-arrow-clockwise me-1"></i>
                  Retry Health Check
                </button>
                <Link to="/login" className="btn btn-primary">
                  <i className="bi bi-box-arrow-in-right me-1"></i>
                  Go to Login Page
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
