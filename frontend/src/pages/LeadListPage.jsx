import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  Eye,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import ImportModal from '../components/ImportModal';
import LeadFilters from '../components/LeadFilters';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import SkeletonLoader from '../components/SkeletonLoader';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import {
  deleteLead,
  exportLeadsCsv,
  getActiveSources,
  getActiveStatuses,
  getLeads,
  getPermittedCreators,
} from '../services/api';

const DEFAULT_FILTERS = {
  search: '',
  source_id: '',
  status_id: '',
  created_by: '',
  start_date: '',
  end_date: '',
  page: 1,
  limit: 10,
};

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function LeadListPage() {
  const { user } = useAuth();
  const location = useLocation();
  const showCreatorFilter =
    user?.role === 'admin' || user?.role === 'manager';
  const canImportExport =
    user?.role === 'admin' || user?.role === 'manager';

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
    limit: 10,
  });

  const [sources, setSources] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [creators, setCreators] = useState([]);

  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState(
    location.state?.successMessage || ''
  );

  useEffect(() => {
    let isMounted = true;

    async function loadLookups() {
      try {
        const [srcRes, stRes, userRes] = await Promise.all([
          getActiveSources(),
          getActiveStatuses(),
          showCreatorFilter ? getPermittedCreators() : Promise.resolve(null),
        ]);

        if (!isMounted) return;
        setSources(srcRes?.data?.sources || []);
        setStatuses(stRes?.data?.statuses || []);
        if (userRes) {
          setCreators(userRes?.data?.users || []);
        }
      } catch {
        // Lookup errors will surface if main leads fetch fails
      }
    }

    loadLookups();
    return () => {
      isMounted = false;
    };
  }, [showCreatorFilter]);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');

    try {
      const params = {
        page: filters.page,
        limit: filters.limit,
      };
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.source_id) params.source_id = filters.source_id;
      if (filters.status_id) params.status_id = filters.status_id;
      if (filters.created_by) params.created_by = filters.created_by;
      if (filters.start_date) params.start_date = filters.start_date;
      if (filters.end_date) params.end_date = filters.end_date;

      const res = await getLeads(params);
      setLeads(res?.data?.leads || []);
      setPagination(
        res?.data?.pagination || {
          currentPage: 1,
          totalPages: 1,
          totalRecords: 0,
          limit: filters.limit,
        }
      );
    } catch (error) {
      setErrorMessage(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to load leads.'
      );
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  async function handleExportCsv() {
    setExporting(true);
    setErrorMessage('');
    try {
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.source_id) params.source_id = filters.source_id;
      if (filters.status_id) params.status_id = filters.status_id;
      if (filters.created_by) params.created_by = filters.created_by;
      if (filters.start_date) params.start_date = filters.start_date;
      if (filters.end_date) params.end_date = filters.end_date;

      const blob = await exportLeadsCsv(params);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `leads_export_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setErrorMessage(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to export CSV.'
      );
    } finally {
      setExporting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await deleteLead(deleteTarget.id);
      setSuccessMessage(res?.message || 'Lead deleted successfully.');
      setDeleteTarget(null);
      await fetchLeads();
    } catch (error) {
      setErrorMessage(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to delete lead.'
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="container-fluid px-0">
      <PageHeader
        title="All Leads"
        subtitle="Search, filter, and manage your sales pipeline."
        badge={
          <span className="status-badge status-new">
            {pagination.totalRecords} total
          </span>
        }
        actions={
          <>
            {canImportExport && (
              <>
                <button
                  type="button"
                  className="btn btn-light border btn-sm d-inline-flex align-items-center gap-1"
                  onClick={() => setShowImportModal(true)}
                >
                  <Upload size={14} />
                  <span>Import CSV</span>
                </button>
                <button
                  type="button"
                  className="btn btn-light border btn-sm d-inline-flex align-items-center gap-1"
                  onClick={handleExportCsv}
                  disabled={exporting}
                >
                  <Download size={14} />
                  <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
                </button>
              </>
            )}
            <Link
              to="/leads/new"
              className="btn gradient-button btn-sm d-inline-flex align-items-center gap-1"
            >
              <Plus size={15} />
              <span>Add Lead</span>
            </Link>
          </>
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

      <LeadFilters
        filters={filters}
        sources={sources}
        statuses={statuses}
        creators={creators}
        showCreatorFilter={showCreatorFilter}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      <div className="dashboard-card overflow-hidden">
        {loading ? (
          <div className="p-3">
            <SkeletonLoader rows={6} height={32} />
          </div>
        ) : leads.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No leads match your filters"
            description="Try adjusting your search criteria or add a new lead."
            action={
              <Link to="/leads/new" className="btn btn-sm gradient-button">
                Add Lead
              </Link>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="table modern-table align-middle">
              <thead>
                <tr>
                  <th>Lead Name</th>
                  <th>Phone</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Created By</th>
                  <th>Created Date</th>
                  <th>Updated Date</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <span
                          className="lf-avatar"
                          style={{ width: '30px', height: '30px', fontSize: '11px' }}
                        >
                          {getInitials(lead.name)}
                        </span>
                        <Link
                          to={`/leads/${lead.id}`}
                          className="fw-semibold text-dark text-decoration-none"
                        >
                          {lead.name}
                        </Link>
                      </div>
                    </td>
                    <td className="text-secondary text-nowrap">
                      {lead.country_code} {lead.phone}
                    </td>
                    <td>{lead.source_name || '—'}</td>
                    <td>
                      <StatusBadge status={lead.status_name} />
                    </td>
                    <td>{lead.created_by_name || '—'}</td>
                    <td className="text-muted small text-nowrap">
                      {lead.created_at || '—'}
                    </td>
                    <td className="text-muted small text-nowrap">
                      {lead.updated_at || '—'}
                    </td>
                    <td className="text-end text-nowrap">
                      <div className="d-inline-flex gap-1">
                        <Link
                          to={`/leads/${lead.id}`}
                          className="btn btn-sm btn-light border p-1 px-2"
                          title="View lead"
                          aria-label={`View ${lead.name}`}
                        >
                          <Eye size={14} />
                        </Link>
                        <Link
                          to={`/leads/${lead.id}/edit`}
                          className="btn btn-sm btn-light border p-1 px-2 text-primary"
                          title="Edit lead"
                          aria-label={`Edit ${lead.name}`}
                        >
                          <Pencil size={14} />
                        </Link>
                        <button
                          type="button"
                          className="btn btn-sm btn-light border p-1 px-2 text-danger"
                          title="Delete lead"
                          aria-label={`Delete ${lead.name}`}
                          onClick={() => setDeleteTarget(lead)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination
        pagination={pagination}
        onPageChange={(nextPage) =>
          setFilters((prev) => ({ ...prev, page: nextPage }))
        }
        onLimitChange={(nextLimit) =>
          setFilters((prev) => ({ ...prev, limit: nextLimit, page: 1 }))
        }
      />

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Delete Lead"
        message={`Are you sure you want to delete "${deleteTarget?.name}" (${deleteTarget?.country_code} ${deleteTarget?.phone})?`}
        confirmLabel="Delete"
        confirmVariant="danger"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ImportModal
        show={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImported={fetchLeads}
      />
    </div>
  );
}

export default LeadListPage;
