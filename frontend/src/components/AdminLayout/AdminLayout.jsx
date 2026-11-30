import './AdminLayout.css';
import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  RiArchiveLine,
  RiArrowLeftLine,
  RiBarChartBoxLine,
  RiBuilding2Line,
  RiCalendarCheckLine,
  RiCalendarLine,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiCloseLine,
  RiDashboardLine,
  RiEditLine,
  RiFileList3Line,
  RiHistoryLine,
  RiMenu3Line,
  RiNotification3Line,
  RiSettings3Line,
  RiTeamLine,
  RiTimeLine,
  RiUserLine,
  RiUserStarLine
} from 'react-icons/ri';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAdminStats } from '../../hooks/useAdminStats.js';

const NAV_GROUPS = [
  {
    label: 'Main',
    items: [
      { to: '/admin', label: 'Dashboard', Icon: RiDashboardLine, exact: true }
    ]
  },
  {
    label: 'Property management',
    items: [
      { to: '/admin/properties', label: 'All Properties', Icon: RiBuilding2Line, exact: true },
      // { to: '/admin/properties?approvalStatus=pending', label: 'Pending Approvals', Icon: RiTimeLine, badge: 'pending' },
      // { to: '/admin/properties?listingStatus=published', label: 'Published Properties', Icon: RiCheckboxCircleLine },
      // { to: '/admin/properties?approvalStatus=rejected', label: 'Rejected Properties', Icon: RiCloseCircleLine },
      // { to: '/admin/change-requests', label: 'Property Change Requests', Icon: RiEditLine }
    ]
  },
  {
    label: 'User management',
    items: [
      { to: '/admin/users', label: 'All Users', Icon: RiTeamLine, exact: true },
      // { to: '/admin/users?role=owner', label: 'Property Owners', Icon: RiUserStarLine },
      // { to: '/admin/users?role=customer', label: 'Customers', Icon: RiUserLine }
    ]
  },
  {
    label: 'Booking management',
    items: [
      { to: '/admin/bookings', label: 'All Bookings', Icon: RiCalendarCheckLine, exact: true },
      // { to: '/admin/bookings?status=pending', label: 'Pending Bookings', Icon: RiTimeLine },
      // { to: '/admin/bookings?status=confirmed', label: 'Confirmed Bookings', Icon: RiCheckboxCircleLine },
      // { to: '/admin/bookings?status=completed', label: 'Completed Bookings', Icon: RiArchiveLine }
    ]
  },
  {
    label: 'Analytics',
    items: [
      { to: '/admin/analytics?view=properties', label: 'Property Analytics', Icon: RiBuilding2Line },
      { to: '/admin/analytics?view=users', label: 'User Analytics', Icon: RiTeamLine },
      { to: '/admin/analytics?view=bookings', label: 'Booking Analytics', Icon: RiBarChartBoxLine }
    ]
  },
  {
    label: 'System',
    items: [
      // { to: '/notifications', label: 'Notifications', Icon: RiNotification3Line },
      // { to: '/admin/activity', label: 'Activity Logs', Icon: RiHistoryLine },
      { to: '/admin/settings', label: 'Settings', Icon: RiSettings3Line }
    ]
  }
];

const PAGE_LABELS = [
  ['/admin/change-requests', 'Change Requests'],
  ['/admin/analytics', 'Analytics'],
  ['/admin/activity', 'Activity Logs'],
  ['/admin/settings', 'Settings'],
  ['/admin/users', 'Users'],
  ['/admin/bookings', 'Bookings'],
  ['/admin/properties', 'Properties'],
  ['/admin', 'Dashboard']
];

function isActive(location, item) {
  const [pathname, search = ''] = item.to.split('?');
  if (location.pathname !== pathname) return false;
  if (item.exact) return true;
  const expected = new URLSearchParams(search);
  const actual = new URLSearchParams(location.search);
  if (![...expected.keys()].length) return true;
  return [...expected.entries()].every(([key, value]) => actual.get(key) === value);
}

function AdminNavItem({ item, badge, onNavigate, collapsed }) {
  const location = useLocation();
  const active = isActive(location, item);
  const Icon = item.Icon;
  return (
    <Link
      to={item.to}
      className={`admin-nav-item ${active ? 'is-active' : ''} ${collapsed ? 'is-collapsed' : ''}`}
      title={collapsed ? item.label : undefined}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
    >
      <Icon className="admin-nav-icon" aria-hidden="true" />
      <span className="admin-nav-label">{item.label}</span>
      {badge > 0 && <span className="admin-nav-badge">{badge}</span>}
    </Link>
  );
}

export function AdminLayout() {
  const location = useLocation();
  const { user } = useAuth();
  const { stats, loading: statsLoading, refresh } = useAdminStats();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('ozark.adminSidebarCollapsed') === '1');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('ozark.adminSidebarCollapsed', collapsed ? '1' : '0');
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const currentLabel = PAGE_LABELS.find(([path]) => location.pathname === path || location.pathname.startsWith(`${path}/`))?.[1] || 'Admin';

  const renderSidebar = (mobile = false) => {
    const compact = !mobile && collapsed;
    return (
      <aside className={`admin-sidebar ${compact ? 'is-collapsed' : ''}`}>


        <div className="admin-sidebar-foot">
          {!compact && (
            <div className="admin-sidebar-user">
              <span className="admin-user-avatar">{(user?.fullName || 'AD').slice(0, 2).toUpperCase()}</span>
              <span><strong>{user?.fullName || 'Administrator'}</strong><small>Administrator</small></span>
            </div>
          )}
          {!mobile && (
            <button
              type="button"
              className="admin-collapse-button"
              onClick={() => setCollapsed((value) => !value)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? '»' : '«'}
            </button>
          )}
        </div>

        <nav className="admin-sidebar-nav" aria-label="Admin navigation">
          {NAV_GROUPS.map((group) => (
            <div className="admin-nav-group" key={group.label}>
              {group.items.map((item) => (
                <AdminNavItem
                  key={item.to}
                  item={item}
                  collapsed={compact}
                  badge={item.badge === 'pending' ? stats.properties.pending : 0}
                  onNavigate={() => setMobileOpen(false)}
                />
              ))}
            </div>
          ))}
        </nav>

      </aside>
    );
  };

  return (
    <div className="admin-shell">
      <div className={`admin-desktop-sidebar ${collapsed ? 'is-collapsed' : ''}`}>{renderSidebar()}</div>

      <div className={`admin-mobile-drawer ${mobileOpen ? 'is-open' : ''}`} aria-hidden={!mobileOpen}>
        <div className="admin-mobile-backdrop" onClick={() => setMobileOpen(false)} />
        <div className="admin-mobile-panel">{renderSidebar(true)}</div>
      </div>

      <div className="admin-main">
        <header className={`admin-topbar ${mobileOpen ? 'is-drawer-open' : ''}`}>
          <div className="admin-topbar-left">
            <button
              id='closeandopennavbar'
              type="button"
              className="admin-icon-button admin-menu-button"
              aria-label="Open admin navigation"
              onClick={() => setMobileOpen(true)}
            >
              <RiMenu3Line />
            </button>
            <span className="admin-breadcrumb">Admin <span>/</span> <strong>{currentLabel}</strong></span>
          </div>
          <div className="admin-topbar-right">
            {!statsLoading && stats.properties.pending > 0 && (
              <span className="admin-topbar-alert"><RiTimeLine /> {stats.properties.pending} pending</span>
            )}
            <button type="button" className="admin-topbar-refresh" onClick={refresh} disabled={statsLoading}>
              {statsLoading ? 'Refreshing…' : 'Refresh'}
            </button>
            <Link className="admin-topbar-site" to="/"><RiArrowLeftLine /> View site</Link>
            
          </div>
        </header>

        <main className="admin-content">
          <Outlet context={{ stats, statsLoading, refreshStats: refresh }} />
        </main>
      </div>
    </div>
  );
}
