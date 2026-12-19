import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ErrorMessage from '../components/ErrorMessage';
import LeadForm from '../components/LeadForm';
import Loader from '../components/Loader';
import PageHeader from '../components/PageHeader';
import { editLead, getActiveSources, getLeadById } from '../services/api';

function EditLeadPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [lead, setLead] = useState(null);
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    let isMounted = true;

    async function loadLeadAndSources() {
      try {
        const [leadRes, srcRes] = await Promise.all([
          getLeadById(id),
          getActiveSources(),
        ]);
        if (!isMounted) return;
        setLead(leadRes?.data?.lead || null);
        setSources(srcRes?.data?.sources || []);
      } catch (error) {
        if (!isMounted) return;
        setErrorMessage(
          error.forbiddenMessage ||
            error.response?.data?.message ||
            'Failed to load lead details.'
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadLeadAndSources();
    return () => {
      isMounted = false;
    };
  }, [id]);

  async function handleEditLead(payload) {
    setSubmitting(true);
    setErrorMessage('');
    setFieldErrors({});

    try {
      const res = await editLead(id, payload);
      navigate('/leads', {
        replace: true,
        state: { successMessage: res?.message || 'Lead updated successfully.' },
      });
    } catch (error) {
      setFieldErrors(error.response?.data?.errors || {});
      setErrorMessage(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to update lead.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container-fluid px-0">
      <PageHeader
        title="Edit Lead"
        subtitle="Update contact information or lead source."
        actions={
          <Link
            to="/leads"
            className="btn btn-light border btn-sm d-inline-flex align-items-center gap-1"
          >
            <ArrowLeft size={14} />
            <span>Back to Leads</span>
          </Link>
        }
      />

      <ErrorMessage
        message={errorMessage}
        onDismiss={() => setErrorMessage('')}
      />

      <div className="form-card p-4">
        {loading ? (
          <Loader label="Loading lead..." />
        ) : !lead ? (
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => navigate('/leads')}
          >
            Back to Leads
          </button>
        ) : (
          <LeadForm
            initialValues={lead}
            sources={sources}
            isEdit={true}
            submitting={submitting}
            fieldErrors={fieldErrors}
            onSubmit={handleEditLead}
            onCancel={() => navigate('/leads')}
          />
        )}
      </div>
    </div>
  );
}

export default EditLeadPage;
