import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Plus,
  Power,
  Search,
  UserCog,
} from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import PageHeader from '../components/PageHeader';
import SkeletonLoader from '../components/SkeletonLoader';
import api from '../services/api';

const INITIAL_FORM = {
  id: null,
  name: '',
  email: '',
  password: '',
  role: 'user',
  team_id: '',
};

const ROLE_BADGE_MAP = {
  admin: 'role-badge-admin',
  manager: 'role-badge-manager',
  user: 'role-badge-user',
};

function UsersPage() {
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [showFormModal, setShowFormModal] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [confirmTarget, setConfirmTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (roleFilter) params.role = roleFilter;
      if (statusFilter !== '') params.is_active = statusFilter;

      const [usersRes, teamsRes] = await Promise.all([
        api.get('/admin/users', { params }),
        api.get('/admin/teams'),
      ]);

      setUsers(usersRes.data?.data?.users || []);
      setTeams(teamsRes.data?.data?.teams || []);
    } catch (error) {
      setErrorMessage(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to load users.'
      );
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openAddModal() {
    setFormError('');
    setForm(INITIAL_FORM);
    setShowFormModal(true);
  }

  function openEditModal(user) {
    setFormError('');
    setForm({
      id: user.id,
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      team_id: user.team_id ? String(user.team_id) : '',
    });
    setShowFormModal(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setSuccessMessage('');
    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        team_id: form.team_id ? Number(form.team_id) : null,
      };
      if (form.password) {
        payload.password = form.password;
      }

      if (form.id) {
        const res = await api.put(`/admin/users/${form.id}`, payload);
        setSuccessMessage(res.data?.message || 'User updated successfully.');
      } else {
        const res = await api.post('/admin/users', payload);
        setSuccessMessage(res.data?.message || 'User created successfully.');
      }

      setShowFormModal(false);
      setForm(INITIAL_FORM);
      await loadData();
    } catch (error) {
      const fieldErrors = error.response?.data?.errors;
      if (fieldErrors) {
        setFormError(Object.values(fieldErrors).join(' '));
      } else {
        setFormError(
          error.forbiddenMessage ||
            error.response?.data?.message ||
            'Failed to save user.'
        );
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmToggle() {
    if (!confirmTarget) return;
    setSaving(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await api.patch(`/admin/users/${confirmTarget.id}/status`);
      setSuccessMessage(res.data?.message || 'User status updated.');
      setConfirmTarget(null);
      await loadData();
    } catch (error) {
      setErrorMessage(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to update user status.'
      );
      setConfirmTarget(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="container-fluid px-0">
      <PageHeader
        title="User Management"
        subtitle="Create accounts, assign roles and teams, and manage access."
        actions={
          <button
            type="button"
            className="btn gradient-button btn-sm d-inline-flex align-items-center gap-1"
            onClick={openAddModal}
          >
            <Plus size={15} />
            <span>Add User</span>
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

      {/* Search & Filters */}
      <div className="dashboard-card p-3 mb-3">
        <div className="row g-2">
          <div className="col-md-5">
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-white border-end-0 text-muted">
                <Search size={14} />
              </span>
              <input
                type="text"
                className="form-control border-start-0"
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-6 col-md-3">
            <select
              className="form-select form-select-sm"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="user">User</option>
            </select>
          </div>
          <div className="col-6 col-md-3">
            <select
              className="form-select form-select-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="dashboard-card overflow-hidden">
        {loading ? (
          <div className="p-3">
            <SkeletonLoader rows={5} height={32} />
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={UserCog}
            title="No users found"
            description="Adjust your search or add a new team member."
          />
        ) : (
          <div className="table-responsive">
            <table className="table modern-table align-middle">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Team</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isActive = Number(u.is_active) === 1;
                  return (
                    <tr key={u.id}>
                      <td className="fw-semibold">{u.name}</td>
                      <td className="text-secondary">{u.email}</td>
                      <td>
                        <span
                          className={`status-badge text-capitalize ${
                            ROLE_BADGE_MAP[u.role] || 'status-custom'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td>{u.team_name || <span className="text-muted">—</span>}</td>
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
                            title="Edit user"
                            onClick={() => openEditModal(u)}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm btn-light border p-1 px-2 ${
                              isActive ? 'text-danger' : 'text-success'
                            }`}
                            title={isActive ? 'Deactivate user' : 'Activate user'}
                            onClick={() => setConfirmTarget(u)}
                          >
                            <Power size={14} />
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

      {/* Add / Edit User Modal */}
      {showFormModal && (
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
                  {form.id ? 'Edit User' : 'Add New User'}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowFormModal(false)}
                  disabled={saving}
                ></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  <ErrorMessage
                    message={formError}
                    onDismiss={() => setFormError('')}
                  />

                  <div className="mb-3">
                    <label className="form-label">
                      Name <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">
                      Email <span className="text-danger">*</span>
                    </label>
                    <input
                      type="email"
                      className="form-control"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">
                      Password{' '}
                      {form.id ? (
                        <span className="text-muted small">(optional)</span>
                      ) : (
                        <span className="text-danger">*</span>
                      )}
                    </label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder={
                        form.id ? 'Leave blank to keep existing' : 'Min 6 characters'
                      }
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      required={!form.id}
                    />
                  </div>

                  <div className="row g-3">
                    <div className="col-sm-6">
                      <label className="form-label">Role</label>
                      <select
                        className="form-select"
                        value={form.role}
                        onChange={(e) => setForm({ ...form, role: e.target.value })}
                      >
                        <option value="user">User</option>
                        <option value="manager">Manager</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    <div className="col-sm-6">
                      <label className="form-label">
                        Team{' '}
                        {form.role !== 'admin' && (
                          <span className="text-danger">*</span>
                        )}
                      </label>
                      <select
                        className="form-select"
                        value={form.team_id}
                        onChange={(e) =>
                          setForm({ ...form, team_id: e.target.value })
                        }
                        required={form.role !== 'admin'}
                      >
                        <option value="">
                          {form.role === 'admin'
                            ? 'None (Global)'
                            : 'Select team...'}
                        </option>
                        {teams.map((team) => (
                          <option key={team.id} value={team.id}>
                            {team.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-top">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm px-3"
                    onClick={() => setShowFormModal(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn gradient-button btn-sm px-4"
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : form.id ? 'Update User' : 'Create User'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        show={Boolean(confirmTarget)}
        title={
          Number(confirmTarget?.is_active) === 1
            ? 'Deactivate User'
            : 'Activate User'
        }
        message={`Are you sure you want to ${
          Number(confirmTarget?.is_active) === 1 ? 'deactivate' : 'activate'
        } "${confirmTarget?.name}"?`}
        confirmLabel={
          Number(confirmTarget?.is_active) === 1 ? 'Deactivate' : 'Activate'
        }
        confirmVariant={
          Number(confirmTarget?.is_active) === 1 ? 'danger' : 'success'
        }
        busy={saving}
        onConfirm={handleConfirmToggle}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}

export default UsersPage;
