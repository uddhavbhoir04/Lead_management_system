import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Layers, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import PageHeader from '../components/PageHeader';
import SkeletonLoader from '../components/SkeletonLoader';
import api from '../services/api';

function SourcesPage() {
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ id: null, name: '' });
  const [formError, setFormError] = useState('');

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);

  const loadSources = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const res = await api.get('/admin/sources');
      setSources(res.data?.data?.sources || []);
    } catch (error) {
      setErrorMessage(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to load sources.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSources();
  }, [loadSources]);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setSuccessMessage('');
    setSaving(true);

    try {
      if (form.id) {
        const res = await api.put(`/admin/sources/${form.id}`, {
          name: form.name.trim(),
        });
        setSuccessMessage(res.data?.message || 'Source updated.');
      } else {
        const res = await api.post('/admin/sources', {
          name: form.name.trim(),
        });
        setSuccessMessage(res.data?.message || 'Source created.');
      }
      setShowModal(false);
      setForm({ id: null, name: '' });
      await loadSources();
    } catch (error) {
      const fieldErrors = error.response?.data?.errors;
      setFormError(
        fieldErrors
          ? Object.values(fieldErrors).join(' ')
          : error.response?.data?.message || 'Failed to save source.'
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
        const res = await api.delete(`/admin/sources/${confirmAction.item.id}`);
        setSuccessMessage(res.data?.message || 'Source deleted.');
      } else {
        const res = await api.patch(
          `/admin/sources/${confirmAction.item.id}/status`
        );
        setSuccessMessage(res.data?.message || 'Source status updated.');
      }
      setConfirmAction(null);
      await loadSources();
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
        title="Source Management"
        subtitle="Configure lead acquisition channels. Referenced sources can be deactivated."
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
            <span>Add Source</span>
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
            <SkeletonLoader rows={4} height={32} />
          </div>
        ) : sources.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No sources found"
            description="Add lead sources such as Website, Facebook, or Referral."
          />
        ) : (
          <div className="table-responsive">
            <table className="table modern-table align-middle">
              <thead>
                <tr>
                  <th>Source Name</th>
                  <th>Linked Leads</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sources.map((src) => {
                  const isUsed = Number(src.lead_count || 0) > 0;
                  const isActive = Number(src.is_active) === 1;

                  return (
                    <tr key={src.id}>
                      <td className="fw-semibold">{src.name}</td>
                      <td>{src.lead_count ?? 0}</td>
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
                            title="Edit source"
                            onClick={() => {
                              setFormError('');
                              setForm({ id: src.id, name: src.name });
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
                            title={isActive ? 'Deactivate source' : 'Activate source'}
                            onClick={() =>
                              setConfirmAction({ type: 'toggle', item: src })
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
                                ? 'Referenced sources cannot be deleted; deactivate instead.'
                                : 'Delete unused source'
                            }
                            onClick={() =>
                              setConfirmAction({ type: 'delete', item: src })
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

      {/* Add / Edit Source Modal */}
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
                  {form.id ? 'Edit Source' : 'Add New Source'}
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
                    Source Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. LinkedIn, Referral"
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
                    {saving ? 'Saving...' : form.id ? 'Update' : 'Add Source'}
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
            ? 'Delete Source'
            : Number(confirmAction?.item?.is_active) === 1
            ? 'Deactivate Source'
            : 'Activate Source'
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

export default SourcesPage;
