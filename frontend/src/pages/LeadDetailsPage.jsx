import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MessageSquarePlus,
  Pencil,
  Trash2,
  User,
} from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import ErrorMessage from '../components/ErrorMessage';
import FollowUpForm from '../components/FollowUpForm';
import HistoryTimeline from '../components/HistoryTimeline';
import Loader from '../components/Loader';
import StatusBadge from '../components/StatusBadge';
import {
  createFollowUp,
  deleteLead,
  getActiveStatuses,
  getLeadById,
  getLeadHistory,
} from '../services/api';

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function LeadDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [lead, setLead] = useState(null);
  const [history, setHistory] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [submittingFollowUp, setSubmittingFollowUp] = useState(false);
  const [followUpErrors, setFollowUpErrors] = useState({});
  const [deleting, setDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadLeadData = useCallback(async () => {
    setErrorMessage('');
    try {
      const [leadRes, historyRes, statusesRes] = await Promise.all([
        getLeadById(id),
        getLeadHistory(id),
        getActiveStatuses(),
      ]);

      setLead(leadRes?.data?.lead || null);
      setHistory(historyRes?.data?.history || []);
      setStatuses(statusesRes?.data?.statuses || []);
    } catch (error) {
      setErrorMessage(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to load lead details.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadLeadData();
  }, [loadLeadData]);

  async function handleFollowUpSubmit(payload) {
    setSubmittingFollowUp(true);
    setFollowUpErrors({});
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await createFollowUp(id, payload);
      setSuccessMessage(res?.message || 'Follow-up recorded successfully.');
      await loadLeadData();
      return true;
    } catch (error) {
      setFollowUpErrors(error.response?.data?.errors || {});
      setErrorMessage(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to save follow-up.'
      );
      return false;
    } finally {
      setSubmittingFollowUp(false);
    }
  }

  async function handleConfirmDelete() {
    setDeleting(true);
    setErrorMessage('');
    try {
      const res = await deleteLead(id);
      navigate('/leads', {
        replace: true,
        state: { successMessage: res?.message || 'Lead deleted successfully.' },
      });
    } catch (error) {
      setErrorMessage(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to delete lead.'
      );
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="container-fluid px-0">
      {/* Top Header */}
      <div className="page-header">
        <div className="d-flex align-items-center gap-3 flex-wrap">
          <Link
            to="/leads"
            className="btn btn-light border btn-sm d-inline-flex align-items-center gap-1"
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </Link>

          {lead && (
            <div className="d-flex align-items-center gap-3">
              <span
                className="lf-avatar"
                style={{ width: '44px', height: '44px', fontSize: '15px' }}
              >
                {getInitials(lead.name)}
              </span>
              <div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <h1 className="page-header-title" style={{ fontSize: '22px' }}>
                    {lead.name}
                  </h1>
                  <StatusBadge status={lead.status_name} />
                </div>
                <div className="small text-muted">
                  {lead.country_code} {lead.phone}
                </div>
              </div>
            </div>
          )}
        </div>

        {lead && (
          <div className="d-flex gap-2">
            <Link
              to={`/leads/${lead.id}/edit`}
              className="btn btn-light border btn-sm d-inline-flex align-items-center gap-1"
            >
              <Pencil size={14} />
              <span>Edit</span>
            </Link>
            <button
              type="button"
              className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
              onClick={() => setShowDeleteModal(true)}
            >
              <Trash2 size={14} />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>

      <ErrorMessage
        message={errorMessage}
        onDismiss={() => setErrorMessage('')}
      />

      {successMessage && (
        <div
          className="alert alert-success d-flex align-items-center justify-content-between py-2 px-3 mb-3 small"
          role="alert"
        >
          <div className="d-flex align-items-center gap-2">
            <CheckCircle2 size={16} />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            className="btn-close btn-sm"
            onClick={() => setSuccessMessage('')}
            aria-label="Close"
          ></button>
        </div>
      )}

      {loading ? (
        <div className="dashboard-card p-4">
          <Loader label="Loading lead details..." />
        </div>
      ) : (
        lead && (
          <div className="row g-4">
            {/* Left Column: Lead Info + Add Follow-up */}
            <div className="col-lg-5 d-flex flex-column gap-4">
              <div className="dashboard-card">
                <div className="dashboard-card-header">
                  <div className="d-flex align-items-center gap-2">
                    <User size={18} className="text-primary" />
                    <h2 className="dashboard-card-title">Lead Information</h2>
                  </div>
                </div>
                <div className="p-3">
                  <dl className="row mb-0 small gy-2">
                    <dt className="col-sm-4 text-muted fw-medium">Name</dt>
                    <dd className="col-sm-8 fw-semibold text-dark mb-0">
                      {lead.name}
                    </dd>

                    <dt className="col-sm-4 text-muted fw-medium">Phone</dt>
                    <dd className="col-sm-8 mb-0">
                      {lead.country_code} {lead.phone}
                    </dd>

                    <dt className="col-sm-4 text-muted fw-medium">Source</dt>
                    <dd className="col-sm-8 mb-0">{lead.source_name || '—'}</dd>

                    <dt className="col-sm-4 text-muted fw-medium">Status</dt>
                    <dd className="col-sm-8 mb-0">
                      <StatusBadge status={lead.status_name} />
                    </dd>

                    <dt className="col-sm-4 text-muted fw-medium">Created By</dt>
                    <dd className="col-sm-8 mb-0">
                      {lead.created_by_name || '—'}
                    </dd>

                    <dt className="col-sm-4 text-muted fw-medium">Created Date</dt>
                    <dd className="col-sm-8 mb-0">{lead.created_at || '—'}</dd>

                    <dt className="col-sm-4 text-muted fw-medium">Updated Date</dt>
                    <dd className="col-sm-8 mb-0">{lead.updated_at || '—'}</dd>
                  </dl>
                </div>
              </div>

              <div className="dashboard-card">
                <div className="dashboard-card-header">
                  <div className="d-flex align-items-center gap-2">
                    <MessageSquarePlus size={18} className="text-primary" />
                    <h2 className="dashboard-card-title">Add Follow-up</h2>
                  </div>
                </div>
                <div className="p-3">
                  <FollowUpForm
                    key={lead.status_id}
                    currentStatusId={lead.status_id}
                    statuses={statuses}
                    submitting={submittingFollowUp}
                    fieldErrors={followUpErrors}
                    onSubmit={handleFollowUpSubmit}
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Activity History Timeline */}
            <div className="col-lg-7">
              <div className="dashboard-card h-100">
                <div className="dashboard-card-header">
                  <div className="d-flex align-items-center gap-2">
                    <Clock size={18} className="text-primary" />
                    <h2 className="dashboard-card-title">Activity History</h2>
                  </div>
                  <span className="small text-muted">
                    {history.length} {history.length === 1 ? 'entry' : 'entries'}
                  </span>
                </div>
                <div className="p-3">
                  <HistoryTimeline history={history} />
                </div>
              </div>
            </div>
          </div>
        )
      )}

      <ConfirmModal
        show={showDeleteModal}
        title="Delete Lead"
        message={`Are you sure you want to delete "${lead?.name}"?`}
        confirmLabel="Delete"
        confirmVariant="danger"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}

export default LeadDetailsPage;
