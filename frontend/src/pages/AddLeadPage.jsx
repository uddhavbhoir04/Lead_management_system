import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ErrorMessage from '../components/ErrorMessage';
import LeadForm from '../components/LeadForm';
import Loader from '../components/Loader';
import PageHeader from '../components/PageHeader';
import {
  createLead,
  getActiveSources,
  getActiveStatuses,
} from '../services/api';

function AddLeadPage() {
  const navigate = useNavigate();

  const [sources, setSources] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [loadingLookups, setLoadingLookups] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    let isMounted = true;

    async function loadLookups() {
      try {
        const [srcRes, stRes] = await Promise.all([
          getActiveSources(),
          getActiveStatuses(),
        ]);
        if (!isMounted) return;
        setSources(srcRes?.data?.sources || []);
        setStatuses(stRes?.data?.statuses || []);
      } catch (error) {
        if (!isMounted) return;
        setErrorMessage(
          error.response?.data?.message || 'Failed to load sources and statuses.'
        );
      } finally {
        if (isMounted) setLoadingLookups(false);
      }
    }

    loadLookups();
    return () => {
      isMounted = false;
    };
  }, []);

  async function handleCreateLead(payload) {
    setSubmitting(true);
    setErrorMessage('');
    setFieldErrors({});

    try {
      const res = await createLead(payload);
      navigate('/leads', {
        replace: true,
        state: { successMessage: res?.message || 'Lead created successfully.' },
      });
    } catch (error) {
      setFieldErrors(error.response?.data?.errors || {});
      setErrorMessage(
        error.forbiddenMessage ||
          error.response?.data?.message ||
          'Failed to create lead.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container-fluid px-0">
      <PageHeader
        title="Add New Lead"
        subtitle="Enter contact details and assign an initial pipeline status."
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
        {loadingLookups ? (
          <Loader label="Loading form options..." />
        ) : (
          <LeadForm
            sources={sources}
            statuses={statuses}
            isEdit={false}
            submitting={submitting}
            fieldErrors={fieldErrors}
            onSubmit={handleCreateLead}
            onCancel={() => navigate('/leads')}
          />
        )}
      </div>
    </div>
  );
}

export default AddLeadPage;
