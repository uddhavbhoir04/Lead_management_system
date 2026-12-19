import { ChevronLeft, ChevronRight } from 'lucide-react';

function Pagination({ pagination, onPageChange, onLimitChange }) {
  const {
    currentPage = 1,
    totalPages = 1,
    totalRecords = 0,
    limit = 10,
  } = pagination || {};

  if (totalRecords === 0) {
    return null;
  }

  const pages = [];
  for (let i = 1; i <= totalPages; i += 1) {
    pages.push(i);
  }

  return (
    <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 mt-3 px-1">
      <div className="d-flex align-items-center gap-3 small text-muted">
        <span>
          Page <strong className="text-dark">{currentPage}</strong> of{' '}
          <strong className="text-dark">{totalPages}</strong> (
          <strong className="text-dark">{totalRecords}</strong> matching records)
        </span>
        {onLimitChange && (
          <div className="d-flex align-items-center gap-2">
            <span>Rows:</span>
            <select
              className="form-select form-select-sm"
              style={{ width: '74px' }}
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              aria-label="Rows per page"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        )}
      </div>

      <nav aria-label="Lead pagination">
        <ul className="pagination pagination-sm mb-0">
          <li className={`page-item ${currentPage <= 1 ? 'disabled' : ''}`}>
            <button
              type="button"
              className="page-link d-inline-flex align-items-center gap-1"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1}
            >
              <ChevronLeft size={14} />
              Previous
            </button>
          </li>

          {pages.map((pageNumber) => (
            <li
              key={pageNumber}
              className={`page-item ${pageNumber === currentPage ? 'active' : ''}`}
            >
              <button
                type="button"
                className="page-link"
                onClick={() => onPageChange(pageNumber)}
              >
                {pageNumber}
              </button>
            </li>
          ))}

          <li
            className={`page-item ${currentPage >= totalPages ? 'disabled' : ''}`}
          >
            <button
              type="button"
              className="page-link d-inline-flex align-items-center gap-1"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
            >
              Next
              <ChevronRight size={14} />
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

export default Pagination;
