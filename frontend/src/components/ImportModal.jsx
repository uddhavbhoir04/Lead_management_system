import { useRef, useState } from 'react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import ErrorMessage from './ErrorMessage';
import { downloadLeadTemplateCsv, importLeadsCsv } from '../services/api';

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

function triggerBlobDownload(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ImportModal({ show, onClose, onImported }) {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);

  if (!show) {
    return null;
  }

  function validateAndSetFile(file) {
    setFileError('');
    setResult(null);

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setFileError('Only .csv files are allowed.');
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFileError('File size must be 2 MB or less.');
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0] || null;
    validateAndSetFile(file);
  }

  async function handleDownloadTemplate() {
    setFileError('');
    try {
      const blob = await downloadLeadTemplateCsv();
      triggerBlobDownload(blob, 'leads_import_template.csv');
    } catch (error) {
      setFileError(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to download CSV template.'
      );
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!selectedFile) {
      setFileError('Please select a valid CSV file to import.');
      return;
    }

    setUploading(true);
    setFileError('');
    setResult(null);

    try {
      const res = await importLeadsCsv(selectedFile);
      const data = res?.data || null;
      setResult(data);
      if ((data?.summary?.imported || 0) > 0 && onImported) {
        onImported();
      }
    } catch (error) {
      setFileError(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to import CSV.'
      );
    } finally {
      setUploading(false);
    }
  }

  function handleClose() {
    setSelectedFile(null);
    setFileError('');
    setResult(null);
    onClose();
  }

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      role="dialog"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)' }}
    >
      <div className="modal-dialog modal-lg modal-dialog-centered" role="document">
        <div className="modal-content border-0 shadow">
          <div className="modal-header border-bottom">
            <div className="d-flex align-items-center gap-2">
              <span
                className="pastel-icon-box"
                style={{
                  width: '34px',
                  height: '34px',
                  backgroundColor: '#EEF2FF',
                  color: '#6366F1',
                }}
              >
                <Upload size={17} />
              </span>
              <h5 className="modal-title fs-6 fw-semibold mb-0">
                Import Leads from CSV
              </h5>
            </div>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={handleClose}
              disabled={uploading}
            ></button>
          </div>

          <div className="modal-body p-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div className="small text-muted">
                Columns: <code>name, country_code, phone, source, status</code>{' '}
                (max 2 MB, 1000 rows).
              </div>
              <button
                type="button"
                className="btn btn-light border btn-sm d-inline-flex align-items-center gap-1"
                onClick={handleDownloadTemplate}
              >
                <Download size={14} />
                <span>Download Sample CSV</span>
              </button>
            </div>

            <ErrorMessage
              message={fileError}
              onDismiss={() => setFileError('')}
            />

            <form onSubmit={handleSubmit}>
              <div
                className={`dropzone-area mb-3 ${isDragging ? 'is-dragging' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => !uploading && fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="d-none"
                  onChange={(e) => validateAndSetFile(e.target.files?.[0] || null)}
                  disabled={uploading}
                />

                <div
                  className="pastel-icon-box mx-auto mb-2"
                  style={{ backgroundColor: '#EEF2FF', color: '#6366F1' }}
                >
                  <FileSpreadsheet size={20} />
                </div>

                {selectedFile ? (
                  <div>
                    <div className="fw-semibold text-dark">{selectedFile.name}</div>
                    <div className="small text-muted mt-1">
                      {formatFileSize(selectedFile.size)} &middot; Click to change file
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="fw-semibold text-dark mb-1">
                      Drag and drop your CSV file here
                    </div>
                    <div className="small text-muted mb-2">or</div>
                    <button
                      type="button"
                      className="btn btn-sm btn-light border"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                    >
                      Browse File
                    </button>
                  </div>
                )}
              </div>

              {uploading && (
                <div className="progress mb-3" style={{ height: '6px' }}>
                  <div
                    className="progress-bar progress-bar-striped progress-bar-animated"
                    style={{ width: '100%', backgroundColor: '#6366F1' }}
                  ></div>
                </div>
              )}

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm px-3"
                  onClick={handleClose}
                  disabled={uploading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn gradient-button btn-sm px-4 d-inline-flex align-items-center gap-2"
                  disabled={uploading || !selectedFile}
                >
                  {uploading ? (
                    <>
                      <span className="spinner-border spinner-border-sm"></span>
                      <span>Importing...</span>
                    </>
                  ) : (
                    <>
                      <Upload size={14} />
                      <span>Import</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {result?.summary && (
              <div className="mt-4 pt-3 border-top">
                <h6 className="fw-semibold mb-3">Import Summary</h6>
                <div className="row g-2 mb-3 text-center">
                  <div className="col-6 col-sm-3">
                    <div className="rounded-3 p-2 border bg-light">
                      <div className="small text-muted">Total</div>
                      <div className="fs-5 fw-bold text-dark">
                        {result.summary.total}
                      </div>
                    </div>
                  </div>
                  <div className="col-6 col-sm-3">
                    <div
                      className="rounded-3 p-2 border"
                      style={{ backgroundColor: '#D1FAE5', borderColor: '#A7F3D0' }}
                    >
                      <div className="small" style={{ color: '#047857' }}>
                        Imported
                      </div>
                      <div className="fs-5 fw-bold" style={{ color: '#047857' }}>
                        {result.summary.imported}
                      </div>
                    </div>
                  </div>
                  <div className="col-6 col-sm-3">
                    <div
                      className="rounded-3 p-2 border"
                      style={{ backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }}
                    >
                      <div className="small" style={{ color: '#92400E' }}>
                        Duplicate
                      </div>
                      <div className="fs-5 fw-bold" style={{ color: '#92400E' }}>
                        {result.summary.duplicate}
                      </div>
                    </div>
                  </div>
                  <div className="col-6 col-sm-3">
                    <div
                      className="rounded-3 p-2 border"
                      style={{ backgroundColor: '#FEE2E2', borderColor: '#FECACA' }}
                    >
                      <div className="small" style={{ color: '#B91C1C' }}>
                        Invalid
                      </div>
                      <div className="fs-5 fw-bold" style={{ color: '#B91C1C' }}>
                        {result.summary.invalid}
                      </div>
                    </div>
                  </div>
                </div>

                {Array.isArray(result.errors) && result.errors.length > 0 && (
                  <div>
                    <h6 className="fw-semibold text-danger small mb-2">
                      Row Errors
                    </h6>
                    <div
                      className="table-responsive border rounded-3"
                      style={{ maxHeight: '220px' }}
                    >
                      <table className="table modern-table table-sm mb-0">
                        <thead>
                          <tr>
                            <th style={{ width: '80px' }}>Row</th>
                            <th>Reason</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.errors.map((err, index) => (
                            <tr key={`${err.row}-${index}`}>
                              <td className="fw-semibold">#{err.row}</td>
                              <td className="text-danger">{err.reason}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ImportModal;
