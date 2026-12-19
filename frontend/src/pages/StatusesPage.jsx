import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Pencil, Plus, Power, Tag, Trash2 } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import PageHeader from '../components/PageHeader';
import SkeletonLoader from '../components/SkeletonLoader';
import StatusBadge from '../components/StatusBadge';
import api from '../services/api';

function StatusesPage() {
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ id: null, name: '' });
  const [formError, setFormError] = useState('');

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);

  const loadStatuses = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const res = await api.get('/admin/statuses');
      setStatuses(res.data?.data?.statuses || []);
    } catch (error) {
      setErrorMessage(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to load statuses.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatuses();
  }, [loadStatuses]);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setSuccessMessage('');
    setSaving(true);

    try {
      if (form.id) {
        const res = await api.put(`/admin/statuses/${form.id}`, {
          name: form.name.trim(),
        });
        setSuccessMessage(res.data?.message || 'Status updated.');
      } else {
        const res = await api.post('/admin/statuses', {
          name: form.name.trim(),
        });
        setSuccessMessage(res.data?.message || 'Status created.');
      }
      setShowModal(false);
      setForm({ id: null, name: '' });
      await loadStatuses();
    } catch (error) {
      const fieldErrors = error.response?.data?.errors;
      setFormError(
        fieldErrors
          ? Object.values(fieldErrors).join(' ')
          : error.response?.data?.message || 'Failed to save status.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirm() {
    if (!confirmAction) return;
    setSaving(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      if (confirmAction.type === 'delete') {
        const res = await api.delete(`/admin/statuses/${confirmAction.item.id}`);
        setSuccessMessage(res.data?.message || 'Status deleted.');
      } else {
        const res = await api.patch(
          `/admin/statuses/${confirmAction.item.id}/status`
        );
        setSuccessMessage(res.data?.message || 'Status updated.');
      }
      setConfirmAction(null);
      await loadStatuses();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || 'Action could not be completed.'
      );
      setConfirmAction(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="container-fluid px-0">
      <PageHeader
        title="Status Management"
        subtitle="Manage pipeline stages. Referenced statuses can be deactivated."
        actions={
          <button
            type="button"
            className="btn gradient-button btn-sm d-inline-flex align-items-center gap-1"
            onClick={() => {
              setFormError('');
              setForm({ id: null, name: '' });
              setShowModal(true);
            }}
          >
            <Plus size={15} />
            <span>Add Status</span>
          </button>
        }
      />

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

      <div className="dashboard-card overflow-hidden">
        {loading ? (
          <div className="p-3">
            <SkeletonLoader rows={5} height={32} />
          </div>
        ) : statuses.length === 0 ? (
          <EmptyState
            icon={Tag}
            title="No statuses found"
            description="Create pipeline stages to track lead progress."
          />
        ) : (
          <div className="table-responsive">
            <table className="table modern-table align-middle">
              <thead>
                <tr>
                  <th>Status Name</th>
                  <th>References</th>
                  <th>State</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {statuses.map((st) => {
                  const isUsed = Number(st.usage_count || 0) > 0;
                  const isActive = Number(st.is_active) === 1;

                  return (
                    <tr key={st.id}>
                      <td>
                        <StatusBadge status={st.name} />
                      </td>
                      <td>{st.usage_count ?? 0}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            isActive ? 'status-converted' : 'status-custom'
                          }`}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="text-end text-nowrap">
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-light border p-1 px-2 text-primary"
                            title="Edit status"
                            onClick={() => {
                              setFormError('');
                              setForm({ id: st.id, name: st.name });
                              setShowModal(true);
                            }}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm btn-light border p-1 px-2 ${
                              isActive ? 'text-warning' : 'text-success'
                            }`}
                            title={isActive ? 'Deactivate status' : 'Activate status'}
                            onClick={() =>
                              setConfirmAction({ type: 'toggle', item: st })
                            }
                          >
                            <Power size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-light border p-1 px-2 text-danger"
                            disabled={isUsed}
                            title={
                              isUsed
                                ? 'Referenced statuses cannot be deleted; deactivate instead.'
                                : 'Delete unused status'
                            }
                            onClick={() =>
                              setConfirmAction({ type: 'delete', item: st })
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Status Modal */}
      {showModal && (
        <div
          className="modal d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)' }}
        >
          <div className="modal-dialog modal-dialog-centered" role="document">
            <div className="modal-content border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fs-6 fw-semibold mb-0">
                  {form.id ? 'Edit Status' : 'Add New Status'}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                ></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  <ErrorMessage
                    message={formError}
                    onDismiss={() => setFormError('')}
                  />
                  <label className="form-label">
                    Status Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Demo Scheduled"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="modal-footer border-top">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm px-3"
                    onClick={() => setShowModal(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn gradient-button btn-sm px-4"
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : form.id ? 'Update' : 'Add Status'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        show={Boolean(confirmAction)}
        title={
          confirmAction?.type === 'delete'
            ? 'Delete Status'
            : Number(confirmAction?.item?.is_active) === 1
            ? 'Deactivate Status'
            : 'Activate Status'
        }
        message={
          confirmAction?.type === 'delete'
            ? `Are you sure you want to permanently delete "${confirmAction?.item?.name}"?`
            : `Are you sure you want to ${
                Number(confirmAction?.item?.is_active) === 1
                  ? 'deactivate'
                  : 'activate'
              } "${confirmAction?.item?.name}"?`
        }
        confirmLabel={
          confirmAction?.type === 'delete'
            ? 'Delete'
            : Number(confirmAction?.item?.is_active) === 1
            ? 'Deactivate'
            : 'Activate'
        }
        confirmVariant={
          confirmAction?.type === 'delete'
            ? 'danger'
            : Number(confirmAction?.item?.is_active) === 1
            ? 'warning'
            : 'success'
        }
        busy={saving}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}

export default StatusesPage;
