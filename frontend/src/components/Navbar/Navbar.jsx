import './Navbar.css';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  RiAdminLine,
  RiBriefcase4Line,
  RiBuilding2Line,
  RiCalendarCheckLine,
  RiCloseLine,
  RiHeart3Line,
  RiHome5Line,
  RiLogoutBoxRLine,
  RiMenu3Line,
  RiNotification3Line,
  RiUser3Line
} from 'react-icons/ri';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { NavDropdown } from '../NavDropdown/NavDropdown.jsx';
import { SearchBar } from '../SearchBar/SearchBar.jsx';

function initialsFor(value) {
  const parts = String(value || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'OZ';
  return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join('');
}

export function Navbar() {
  const { user, isAuthenticated, hasRole, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [showNavbar, setShowNavbar] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const lastScrollRef = useRef(0);

  useEffect(() => {
    let frame = 0;
    const handleScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (mobileOpen || dropdownOpen) {
          setShowNavbar(true);
          return;
        }
        const currentScroll = window.scrollY;
        const previousScroll = lastScrollRef.current;
        if (currentScroll <= 0) {
          setShowNavbar(true);
          lastScrollRef.current = 0;
          return;
        }
        setShowNavbar(currentScroll <= previousScroll || currentScroll <= 60);
        lastScrollRef.current = currentScroll;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [mobileOpen, dropdownOpen]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 850) setMobileOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnread(0);
      return undefined;
    }
    let active = true;
    const load = () => api.get('/notifications/unread-count')
      .then(({ data }) => { if (active) setUnread(Number(data?.count || 0)); })
      .catch(() => {});
    load();
    const timer = setInterval(load, 60000);
    return () => { active = false; clearInterval(timer); };
  }, [isAuthenticated]);

  const closeMobile = () => setMobileOpen(false);

  const onLogout = async () => {
    closeMobile();
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`.trim();
  const menuItemClass = ({ isActive }) => `nav-dropdown-item ${isActive ? 'is-active' : ''}`.trim();
  const mobileLinkClass = ({ isActive }) => `nav-mobile-link ${isActive ? 'is-active' : ''}`.trim();

  const displayName = user?.fullName || user?.email || 'Account';
  const accountLinks = [
    hasRole('customer') && { to: '/bookings', label: 'My bookings', Icon: RiCalendarCheckLine },
    hasRole('customer') && { to: '/favorites', label: 'Favorites', Icon: RiHeart3Line },
    hasRole('owner') && { to: '/owner/properties', label: 'My properties', Icon: RiBuilding2Line },
    hasRole('owner') && { to: '/owner/bookings', label: 'Booking inbox', Icon: RiBriefcase4Line },
    hasRole('admin') && { to: '/admin/properties', label: 'Admin', Icon: RiAdminLine },
    { to: '/profile', label: 'Profile', Icon: RiUser3Line }
  ].filter(Boolean);

  const notificationLabel = unread > 0
    ? `Notifications, ${unread} unread`
    : 'Notifications';

  return (
    // <header className={`nav ${showNavbar ? 'is-visible' : 'is-hidden'}`}>
    <header className={`nav `}>
      <div className="nav-inner">
        <Link className="nav-brand" to="/" onClick={closeMobile}>
          <span className="nav-brand-mark" aria-hidden="true" />
          <span className="nav-brand-name">OZARK DESTINATION</span>
        </Link>

        <SearchBar className="nav-search-header" />

        <nav className="nav-primary" aria-label="Primary navigation">
          <NavLink className={navLinkClass} to="/" end>
            <RiHome5Line aria-hidden="true" />
            <span>Explore</span>
          </NavLink>

          {isAuthenticated ? (
            <div className="nav-actions">
              <NavLink
                className={({ isActive }) => `nav-icon-button ${isActive ? 'is-active' : ''}`.trim()}
                to="/notifications"
                aria-label={notificationLabel}
                title={notificationLabel}
              >
                <RiNotification3Line aria-hidden="true" />
                {unread > 0 && (
                  <span className="nav-notification-badge">{unread > 9 ? '9+' : unread}</span>
                )}
              </NavLink>

              <NavDropdown
                label={displayName}
                icon={<span className="nav-avatar">{initialsFor(displayName)}</span>}
                onOpenChange={setDropdownOpen}
              >
                {(closeDropdown) => (
                  <>
                    <div className="nav-dropdown-heading">Signed in as</div>
                    <div className="nav-dropdown-email">{user?.email || displayName}</div>
                    <div className="nav-dropdown-divider" />
                    <div className="nav-dropdown-heading">Your space</div>
                    {accountLinks.map(({ to, label, Icon }) => (
                      <NavLink key={to} to={to} role="menuitem" className={menuItemClass} onClick={closeDropdown}>
                        <Icon className="nav-dropdown-item-icon" aria-hidden="true" />
                        <span>{label}</span>
                      </NavLink>
                    ))}
                    <div className="nav-dropdown-divider" />
                    <button
                      type="button"
                      role="menuitem"
                      className="nav-dropdown-item"
                      onClick={() => {
                        closeDropdown();
                        onLogout();
                      }}
                    >
                      <RiLogoutBoxRLine className="nav-dropdown-item-icon" aria-hidden="true" />
                      <span>Log out</span>
                    </button>
                  </>
                )}
              </NavDropdown>
            </div>
          ) : (
            <div className="nav-actions">
              <NavLink className={navLinkClass} to="/login">Log in</NavLink>
              <NavLink
                className={({ isActive }) => `nav-signup ${isActive ? 'is-active' : ''}`.trim()}
                to="/register"
              >
                Create account
              </NavLink>
            </div>
          )}
        </nav>

        <button
          type="button"
          className="nav-menu-toggle"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMobileOpen((current) => !current)}
        >
          {mobileOpen ? <RiCloseLine aria-hidden="true" /> : <RiMenu3Line aria-hidden="true" />}
        </button>
      </div>

      <div className={`nav-overlay ${mobileOpen ? 'is-open' : ''}`}>
        <div
          className={`nav-backdrop ${mobileOpen ? 'is-open' : ''}`}
          onClick={closeMobile}
          aria-hidden="true"
        />

        <nav
          id="mobile-navigation"
          className={`nav-mobile ${mobileOpen ? 'is-open' : ''}`}
          aria-label="Mobile navigation"
          aria-hidden={!mobileOpen}
        >
          <div className="nav-mobile-head">
            <span className="nav-mobile-eyebrow">Menu</span>
            {isAuthenticated && <span className="nav-mobile-user">{displayName}</span>}
          </div>

          <div className="nav-mobile-links">
            <NavLink className={mobileLinkClass} to="/" onClick={closeMobile} end>
              <RiHome5Line aria-hidden="true" />
              <span>Explore</span>
            </NavLink>

            {isAuthenticated && accountLinks.map(({ to, label, Icon }) => (
              <NavLink key={to} to={to} className={mobileLinkClass} onClick={closeMobile}>
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}

            {isAuthenticated && (
              <NavLink className={mobileLinkClass} to="/notifications" onClick={closeMobile}>
                <RiNotification3Line aria-hidden="true" />
                <span>Notifications</span>
                {unread > 0 && <span className="nav-notification-badge">{unread > 9 ? '9+' : unread}</span>}
              </NavLink>
            )}
          </div>

          <div className="nav-mobile-footer">
            {isAuthenticated ? (
              <button type="button" className="nav-mobile-signout" onClick={onLogout}>
                <RiLogoutBoxRLine aria-hidden="true" />
                <span>Log out</span>
              </button>
            ) : (
              <>
                <NavLink className={mobileLinkClass} to="/login" onClick={closeMobile}>
                  <RiUser3Line aria-hidden="true" />
                  <span>Log in</span>
                </NavLink>
                <NavLink
                  className={({ isActive }) => `nav-signup nav-signup-mobile ${isActive ? 'is-active' : ''}`.trim()}
                  to="/register"
                  onClick={closeMobile}
                >
                  Create account
                </NavLink>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
