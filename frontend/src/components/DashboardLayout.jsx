import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  Tag,
  UserCog,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ROUTE_TITLES = [
  { prefix: '/dashboard', title: 'Dashboard', group: 'Overview' },
  { prefix: '/leads/new', title: 'Add Lead', group: 'Lead Management' },
  { prefix: '/leads/', title: 'Lead Details', group: 'Lead Management' },
  { prefix: '/leads', title: 'All Leads', group: 'Lead Management' },
  { prefix: '/admin/users', title: 'Users', group: 'Administration' },
  { prefix: '/admin/teams', title: 'Teams', group: 'Administration' },
  { prefix: '/admin/sources', title: 'Sources', group: 'Administration' },
  { prefix: '/admin/statuses', title: 'Statuses', group: 'Administration' },
];

function getInitials(name) {
  if (!name) return 'LF';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getPageMeta(pathname) {
  if (pathname.endsWith('/edit')) {
    return { title: 'Edit Lead', group: 'Lead Management' };
  }
  const found = ROUTE_TITLES.find((r) => pathname.startsWith(r.prefix));
  return found || { title: 'Dashboard', group: 'Overview' };
}

function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const isAdmin = user?.role === 'admin';
  const pageMeta = getPageMeta(location.pathname);
  const initials = getInitials(user?.name);

  function handleLogout() {
    logout('You have been logged out.');
    navigate('/login', { replace: true });
  }

  function renderNavLinks(isMobile = false) {
    const linkProps = isMobile ? { 'data-bs-dismiss': 'offcanvas' } : {};

    return (
      <>
        <div className="lf-nav-group-label">Overview</div>
        <NavLink
          to="/dashboard"
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          title="Dashboard"
          {...linkProps}
        >
          <LayoutDashboard size={18} className="flex-shrink-0" />
          <span className="sidebar-link-text">Dashboard</span>
        </NavLink>

        <div className="lf-nav-group-label mt-2">Lead Management</div>
        <NavLink
          to="/leads"
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          title="All Leads"
          {...linkProps}
        >
          <Users size={18} className="flex-shrink-0" />
          <span className="sidebar-link-text">All Leads</span>
        </NavLink>

        {isAdmin && (
          <>
            <div className="lf-nav-group-label mt-2">Administration</div>
            <NavLink
              to="/admin/users"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              title="Users"
              {...linkProps}
            >
              <UserCog size={18} className="flex-shrink-0" />
              <span className="sidebar-link-text">Users</span>
            </NavLink>
            <NavLink
              to="/admin/teams"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              title="Teams"
              {...linkProps}
            >
              <GitBranch size={18} className="flex-shrink-0" />
              <span className="sidebar-link-text">Teams</span>
            </NavLink>
            <NavLink
              to="/admin/sources"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              title="Sources"
              {...linkProps}
            >
              <Layers size={18} className="flex-shrink-0" />
              <span className="sidebar-link-text">Sources</span>
            </NavLink>
            <NavLink
              to="/admin/statuses"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              title="Statuses"
              {...linkProps}
            >
              <Tag size={18} className="flex-shrink-0" />
              <span className="sidebar-link-text">Statuses</span>
            </NavLink>
          </>
        )}
      </>
    );
  }

  return (
    <div className="lf-shell">
      {/* Desktop Sticky Sidebar */}
      <aside className={`lf-sidebar d-none d-lg-flex ${collapsed ? 'is-collapsed' : ''}`}>
        <div className="lf-sidebar-header">
          <NavLink to="/dashboard" className="lf-brand">
            <span className="lf-brand-mark">
              <Sparkles size={18} />
            </span>
            <span className="lf-brand-text">LeadFlow</span>
          </NavLink>
          <button
            type="button"
            className="btn btn-sm btn-light border p-1"
            onClick={() => setCollapsed((prev) => !prev)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <nav className="lf-sidebar-nav" aria-label="Sidebar navigation">
          {renderNavLinks(false)}
        </nav>

        <div className="lf-sidebar-footer">
          <div className="d-flex align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-2 min-width-0">
              <span className="lf-avatar">{initials}</span>
              <div className="lf-user-meta text-truncate">
                <div className="small fw-semibold text-dark text-truncate">
                  {user?.name}
                </div>
                <div className="text-muted text-capitalize" style={{ fontSize: '11px' }}>
                  {user?.role}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-light border p-1 text-danger"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Offcanvas Sidebar */}
      <div
        className="offcanvas offcanvas-start d-lg-none"
        tabIndex="-1"
        id="mobileSidebar"
        aria-labelledby="mobileSidebarLabel"
        style={{ width: '260px' }}
      >
        <div className="offcanvas-header border-bottom">
          <div className="lf-brand" id="mobileSidebarLabel">
            <span className="lf-brand-mark">
              <Sparkles size={18} />
            </span>
            <span>LeadFlow</span>
          </div>
          <button
            type="button"
            className="btn-close"
            data-bs-dismiss="offcanvas"
            aria-label="Close"
          ></button>
        </div>
        <div className="offcanvas-body d-flex flex-column justify-content-between p-3">
          <nav aria-label="Mobile navigation">{renderNavLinks(true)}</nav>
          <div className="border-top pt-3 mt-3">
            <div className="d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center gap-2">
                <span className="lf-avatar">{initials}</span>
                <div>
                  <div className="small fw-semibold">{user?.name}</div>
                  <div className="text-muted text-capitalize" style={{ fontSize: '11px' }}>
                    {user?.role}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={handleLogout}
                data-bs-dismiss="offcanvas"
              >
                <LogOut size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Column */}
      <div className="lf-main-column">
        <header className="lf-topbar">
          <div className="d-flex align-items-center gap-3">
            <button
              className="btn btn-sm btn-light border d-lg-none p-2"
              type="button"
              data-bs-toggle="offcanvas"
              data-bs-target="#mobileSidebar"
              aria-controls="mobileSidebar"
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>

            <div>
              <nav aria-label="breadcrumb" className="d-none d-sm-block">
                <ol className="breadcrumb mb-0" style={{ fontSize: '12px' }}>
                  <li className="breadcrumb-item text-muted">LeadFlow</li>
                  <li className="breadcrumb-item text-muted">{pageMeta.group}</li>
                  <li className="breadcrumb-item active fw-semibold text-dark">
                    {pageMeta.title}
                  </li>
                </ol>
              </nav>
              <div className="fw-semibold text-dark d-sm-none">{pageMeta.title}</div>
            </div>
          </div>

          {/* Profile Dropdown */}
          <div className="dropdown">
            <button
              className="btn btn-light bg-white border d-flex align-items-center gap-2 py-1 px-2"
              type="button"
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              <span className="lf-avatar" style={{ width: '30px', height: '30px', fontSize: '12px' }}>
                {initials}
              </span>
              <div className="text-start d-none d-md-block lh-1">
                <div className="small fw-semibold text-dark">{user?.name}</div>
                <div className="text-muted text-capitalize" style={{ fontSize: '11px' }}>
                  {user?.role}
                </div>
              </div>
              <ChevronDown size={14} className="text-muted" />
            </button>
            <ul className="dropdown-menu dropdown-menu-end shadow-sm border">
              <li className="px-3 py-2 border-bottom">
                <div className="small fw-semibold text-dark">{user?.name}</div>
                <div className="text-muted" style={{ fontSize: '12px' }}>
                  {user?.email}
                </div>
              </li>
              <li>
                <button
                  type="button"
                  className="dropdown-item d-flex align-items-center gap-2 text-danger py-2"
                  onClick={handleLogout}
                >
                  <LogOut size={15} />
                  <span>Logout</span>
                </button>
              </li>
            </ul>
          </div>
        </header>

        <main className="lf-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
