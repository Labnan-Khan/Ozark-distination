import './Navbar.css';
import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { RiMenuLine, RiMenuUnfold4Line } from 'react-icons/ri';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { SearchBar } from '../SearchBar/SearchBar.jsx';

export function Navbar() {
  const { user, isAuthenticated, hasRole, logout } = useAuth();
  const [showNavbar, setShowNavbar] = useState(true);
  const [lastScroll, setLastScroll] = useState(0);
  const [clickMenu, setClickMenu] = useState(false);
  const [dropMenu, setDropMenu] = useState(false);
  const [unread, setUnread] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      if (dropMenu) {
        setShowNavbar(true);
        return;
      }
      const currentScroll = window.scrollY;
      if (currentScroll <= 0) {
        setShowNavbar(true);
        setLastScroll(0);
        return;
      }
      setShowNavbar(currentScroll <= lastScroll || currentScroll <= 50);
      setLastScroll(currentScroll);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScroll, dropMenu]);

  useEffect(() => {
    document.body.style.overflow = dropMenu && window.innerWidth <= 850 ? 'hidden' : 'auto';
    return () => { document.body.style.overflow = 'auto'; };
  }, [dropMenu]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 850) {
        setClickMenu(false);
        setDropMenu(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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

  const closeMenu = () => {
    setClickMenu(false);
    setDropMenu(false);
  };

  const toggleMenu = () => {
    setClickMenu((current) => !current);
    setDropMenu((current) => !current);
  };

  const onLogout = async () => {
    closeMenu();
    await logout();
    navigate('/');
  };

  const linkClass = ({ isActive }) => (isActive ? 'active' : undefined);

  return (
    <header className={`nav ${showNavbar ? 'show' : 'hide'}`}>
      <div className="navName">
        <Link to="/" onClick={closeMenu}>
          <div className="navLogo" aria-hidden="true" />
          <div className="navMainRight">
            <p>OZARK DESTINATION</p>
          </div>
        </Link>
      </div>

      <SearchBar className="nav-search-header" />

      <button
        type="button"
        className="navMenu"
        aria-label={dropMenu ? 'Close navigation' : 'Open navigation'}
        aria-expanded={dropMenu}
        onClick={toggleMenu}
      >
        {clickMenu ? <RiMenuUnfold4Line /> : <RiMenuLine />}
      </button>

      <div className={clickMenu ? 'navBackdrop show' : 'navBackdrop'} onClick={closeMenu} aria-hidden="true" />

      <nav aria-label="Main navigation">
        <ul className={`navLi ${dropMenu ? 'navLiM' : ''}`} onClick={closeMenu}>
          <li className="mobile-search-item" onClick={(event) => event.stopPropagation()}>
            <SearchBar className="nav-search-mobile" onDone={closeMenu} />
          </li>
          <li><NavLink className={linkClass} to="/">Home</NavLink></li>
          {hasRole('customer') && <li><NavLink className={linkClass} to="/bookings">My bookings</NavLink></li>}
          {hasRole('customer') && <li><NavLink className={linkClass} to="/favorites">Favorites</NavLink></li>}
          {hasRole('owner') && <li><NavLink className={linkClass} to="/owner/properties">My properties</NavLink></li>}
          {hasRole('owner') && <li><NavLink className={linkClass} to="/owner/bookings">Booking inbox</NavLink></li>}
          {hasRole('admin') && <li><NavLink className={linkClass} to="/admin/properties">Admin</NavLink></li>}
          {isAuthenticated && (
            <li>
              <NavLink className={linkClass} to="/notifications">
                Notifications{unread ? <span className="badge">{unread}</span> : null}
              </NavLink>
            </li>
          )}
          {isAuthenticated ? (
            <>
              <li><NavLink className={linkClass} to="/profile">{user?.fullName || 'Profile'}</NavLink></li>
              <li><button type="button" className="navAction" onClick={onLogout}>Log out</button></li>
            </>
          ) : (
            <>
              <li><NavLink className={linkClass} to="/login">Log in</NavLink></li>
              <li><NavLink className={({ isActive }) => `navAction button small ${isActive ? 'active' : ''}`} to="/register">Sign up</NavLink></li>
            </>
          )}
        </ul>
      </nav>
    </header>
  );
}
