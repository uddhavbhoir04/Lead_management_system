import axios from 'axios';

const TOKEN_STORAGE_KEY = 'lms_token';
const USER_STORAGE_KEY = 'lms_user';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:8080/api');

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach Bearer access token from sessionStorage
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 (expired/invalid session) and 403 (forbidden)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isLoginRequest = requestUrl.includes('/auth/login');

    if (status === 401 && !isLoginRequest) {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      sessionStorage.removeItem(USER_STORAGE_KEY);

      const message =
        error.response?.data?.message ||
        'Your session has expired. Please log in again.';

      window.dispatchEvent(
        new CustomEvent('lms:unauthorized', { detail: { message } })
      );
    }

    if (status === 403) {
      error.forbiddenMessage =
        error.response?.data?.message ||
        'Access denied: you do not have permission to perform this action.';
    }

    return Promise.reject(error);
  }
);

export async function checkApiHealth() {
  const response = await api.get('/health');
  return response.data;
}

export async function loginRequest(email, password) {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
}

export async function getCurrentUserRequest() {
  const response = await api.get('/auth/me');
  return response.data;
}

// Lookup API handlers (for all authenticated roles)
export async function getActiveSources() {
  const response = await api.get('/lookup/sources');
  return response.data;
}

export async function getActiveStatuses() {
  const response = await api.get('/lookup/statuses');
  return response.data;
}

export async function getPermittedCreators() {
  const response = await api.get('/lookup/users');
  return response.data;
}

// Lead Management API handlers
export async function getLeads(params = {}) {
  const response = await api.get('/leads', { params });
  return response.data;
}

export async function getLeadById(id) {
  const response = await api.get(`/leads/${id}`);
  return response.data;
}

export async function createLead(leadData) {
  const response = await api.post('/leads', leadData);
  return response.data;
}

export async function editLead(id, leadData) {
  const response = await api.put(`/leads/${id}`, leadData);
  return response.data;
}

export async function deleteLead(id) {
  const response = await api.delete(`/leads/${id}`);
  return response.data;
}

// Follow-up & History API handlers
export async function createFollowUp(leadId, followUpData) {
  const response = await api.post(`/leads/${leadId}/follow-ups`, followUpData);
  return response.data;
}

export async function getLeadHistory(leadId) {
  const response = await api.get(`/leads/${leadId}/history`);
  return response.data;
}

// Dashboard API handler
export async function getDashboard() {
  const response = await api.get('/dashboard');
  return response.data;
}

// CSV Import / Export API handlers (Admin & Manager only)
export async function importLeadsCsv(file) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/leads/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function exportLeadsCsv(params = {}) {
  const response = await api.get('/leads/export', {
    params,
    responseType: 'blob',
  });
  return response.data;
}

export async function downloadLeadTemplateCsv() {
  const response = await api.get('/leads/import-template', {
    responseType: 'blob',
  });
  return response.data;
}

export { TOKEN_STORAGE_KEY, USER_STORAGE_KEY };
export default api;
