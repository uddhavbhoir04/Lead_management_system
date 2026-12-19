import { RotateCcw, Search } from 'lucide-react';

function LeadFilters({
  filters,
  sources = [],
  statuses = [],
  creators = [],
  showCreatorFilter = false,
  onChange,
  onReset,
}) {
  function handleFieldChange(field, value) {
    onChange({
      ...filters,
      [field]: value,
      page: 1,
    });
  }

  return (
    <div className="dashboard-card p-3 mb-3">
      <div className="row g-2 align-items-end">
        <div className="col-12 col-md-4 col-lg-3">
          <label className="form-label small text-muted mb-1">Search</label>
          <div className="input-group input-group-sm">
            <span className="input-group-text bg-white border-end-0 text-muted">
              <Search size={14} />
            </span>
            <input
              type="text"
              className="form-control border-start-0"
              placeholder="Name or phone..."
              value={filters.search}
              onChange={(e) => handleFieldChange('search', e.target.value)}
            />
          </div>
        </div>

        <div className="col-6 col-md-4 col-lg-2">
          <label className="form-label small text-muted mb-1">Source</label>
          <select
            className="form-select form-select-sm"
            value={filters.source_id}
            onChange={(e) => handleFieldChange('source_id', e.target.value)}
          >
            <option value="">All Sources</option>
            {sources.map((src) => (
              <option key={src.id} value={src.id}>
                {src.name}
              </option>
            ))}
          </select>
        </div>

        <div className="col-6 col-md-4 col-lg-2">
          <label className="form-label small text-muted mb-1">Status</label>
          <select
            className="form-select form-select-sm"
            value={filters.status_id}
            onChange={(e) => handleFieldChange('status_id', e.target.value)}
          >
            <option value="">All Statuses</option>
            {statuses.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        {showCreatorFilter && (
          <div className="col-6 col-md-4 col-lg-2">
            <label className="form-label small text-muted mb-1">Created By</label>
            <select
              className="form-select form-select-sm"
              value={filters.created_by}
              onChange={(e) => handleFieldChange('created_by', e.target.value)}
            >
              <option value="">All Users</option>
              {creators.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="col-6 col-md-4 col-lg-2">
          <label className="form-label small text-muted mb-1">From Date</label>
          <input
            type="date"
            className="form-control form-control-sm"
            value={filters.start_date}
            onChange={(e) => handleFieldChange('start_date', e.target.value)}
          />
        </div>

        <div className="col-6 col-md-4 col-lg-2">
          <label className="form-label small text-muted mb-1">To Date</label>
          <input
            type="date"
            className="form-control form-control-sm"
            value={filters.end_date}
            onChange={(e) => handleFieldChange('end_date', e.target.value)}
          />
        </div>

        <div className="col-6 col-md-4 col-lg-auto">
          <button
            type="button"
            className="btn btn-light border btn-sm d-inline-flex align-items-center gap-1"
            onClick={onReset}
          >
            <RotateCcw size={13} />
            <span>Clear Filters</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default LeadFilters;
