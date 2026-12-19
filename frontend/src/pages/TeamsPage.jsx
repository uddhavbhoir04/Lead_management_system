import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, GitBranch, Pencil, Plus, UserPlus } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import PageHeader from '../components/PageHeader';
import SkeletonLoader from '../components/SkeletonLoader';
import api from '../services/api';

function TeamsPage() {
  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [teamForm, setTeamForm] = useState({ id: null, name: '' });
  const [formError, setFormError] = useState('');

  const [assignForm, setAssignForm] = useState({ team_id: '', user_id: '' });
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [teamsRes, usersRes] = await Promise.all([
        api.get('/admin/teams'),
        api.get('/admin/users'),
      ]);
      setTeams(teamsRes.data?.data?.teams || []);
      setUsers(
        (usersRes.data?.data?.users || []).filter((u) => u.role !== 'admin')
      );
    } catch (error) {
      setErrorMessage(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to load teams.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleTeamSubmit(event) {
    event.preventDefault();
    setFormError('');
    setSuccessMessage('');
    setSaving(true);

    try {
      if (teamForm.id) {
        const res = await api.put(`/admin/teams/${teamForm.id}`, {
          name: teamForm.name.trim(),
        });
        setSuccessMessage(res.data?.message || 'Team updated.');
      } else {
        const res = await api.post('/admin/teams', {
          name: teamForm.name.trim(),
        });
        setSuccessMessage(res.data?.message || 'Team created.');
      }
      setShowModal(false);
      setTeamForm({ id: null, name: '' });
      await loadData();
    } catch (error) {
      const fieldErrors = error.response?.data?.errors;
      setFormError(
        fieldErrors
          ? Object.values(fieldErrors).join(' ')
          : error.response?.data?.message || 'Failed to save team.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleAssignSubmit(event) {
    event.preventDefault();
    if (!assignForm.team_id || !assignForm.user_id) return;

    setErrorMessage('');
    setSuccessMessage('');
    setSaving(true);

    try {
      const res = await api.post(`/admin/teams/${assignForm.team_id}/members`, {
        user_id: Number(assignForm.user_id),
      });
      setSuccessMessage(res.data?.message || 'Member assigned to team.');
      setAssignForm({ team_id: '', user_id: '' });
      await loadData();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || 'Failed to assign member.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="container-fluid px-0">
      <PageHeader
        title="Team Management"
        subtitle="Organize sales teams and assign managers or representatives."
        actions={
          <button
            type="button"
            className="btn gradient-button btn-sm d-inline-flex align-items-center gap-1"
            onClick={() => {
              setFormError('');
              setTeamForm({ id: null, name: '' });
              setShowModal(true);
            }}
          >
            <Plus size={15} />
            <span>Add Team</span>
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

      {/* Quick Assign Member Card */}
      <div className="dashboard-card p-3 mb-3">
        <div className="small fw-semibold text-dark mb-2 d-flex align-items-center gap-2">
          <UserPlus size={15} className="text-primary" />
          <span>Assign Manager or User to Team</span>
        </div>
        <form onSubmit={handleAssignSubmit} className="row g-2 align-items-center">
          <div className="col-sm-5">
            <select
              className="form-select form-select-sm"
              value={assignForm.user_id}
              onChange={(e) =>
                setAssignForm({ ...assignForm, user_id: e.target.value })
              }
              required
            >
              <option value="">Select user or manager...</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-5">
            <select
              className="form-select form-select-sm"
              value={assignForm.team_id}
              onChange={(e) =>
                setAssignForm({ ...assignForm, team_id: e.target.value })
              }
              required
            >
              <option value="">Select team...</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-2 d-grid">
            <button
              type="submit"
              className="btn btn-light border btn-sm"
              disabled={saving}
            >
              Assign
            </button>
          </div>
        </form>
      </div>

      {/* Teams Table */}
      <div className="dashboard-card overflow-hidden">
        {loading ? (
          <div className="p-3">
            <SkeletonLoader rows={3} height={32} />
          </div>
        ) : teams.length === 0 ? (
          <EmptyState
            icon={GitBranch}
            title="No teams found"
            description="Create your first sales team to organize users."
          />
        ) : (
          <div className="table-responsive">
            <table className="table modern-table align-middle">
              <thead>
                <tr>
                  <th>Team Name</th>
                  <th>Members</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {teams.map((team) => (
                  <tr key={team.id}>
                    <td className="fw-semibold">{team.name}</td>
                    <td>
                      <span className="status-badge status-new">
                        {team.member_count ?? 0} members
                      </span>
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-light border p-1 px-2 text-primary"
                        title="Edit team"
                        onClick={() => {
                          setFormError('');
                          setTeamForm({ id: team.id, name: team.name });
                          setShowModal(true);
                        }}
                      >
                        <Pencil size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Team Modal */}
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
                  {teamForm.id ? 'Edit Team' : 'Add New Team'}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                ></button>
              </div>
              <form onSubmit={handleTeamSubmit}>
                <div className="modal-body p-4">
                  <ErrorMessage
                    message={formError}
                    onDismiss={() => setFormError('')}
                  />
                  <label className="form-label">
                    Team Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Sales Team West"
                    value={teamForm.name}
                    onChange={(e) =>
                      setTeamForm({ ...teamForm, name: e.target.value })
                    }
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
                    {saving ? 'Saving...' : teamForm.id ? 'Update' : 'Create Team'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeamsPage;
