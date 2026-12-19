import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';
import AddLeadPage from './pages/AddLeadPage';
import DashboardPage from './pages/DashboardPage';
import EditLeadPage from './pages/EditLeadPage';
import LeadDetailsPage from './pages/LeadDetailsPage';
import LeadListPage from './pages/LeadListPage';
import LoginPage from './pages/LoginPage';
import SourcesPage from './pages/SourcesPage';
import StatusesPage from './pages/StatusesPage';
import TeamsPage from './pages/TeamsPage';
import UsersPage from './pages/UsersPage';

function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />

      {/* Protected routes wrapped in DashboardLayout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/leads" element={<LeadListPage />} />
          <Route path="/leads/new" element={<AddLeadPage />} />
          <Route path="/leads/:id" element={<LeadDetailsPage />} />
          <Route path="/leads/:id/edit" element={<EditLeadPage />} />

          {/* Admin only */}
          <Route element={<RoleRoute allowedRoles={['admin']} />}>
            <Route path="/admin/users" element={<UsersPage />} />
            <Route path="/admin/teams" element={<TeamsPage />} />
            <Route path="/admin/sources" element={<SourcesPage />} />
            <Route path="/admin/statuses" element={<StatusesPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
