import './NavDropdown.css';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { RiArrowDownSLine } from 'react-icons/ri';

export function NavDropdown({ label, icon, children, onOpenChange }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="nav-dropdown">
      <button
        ref={triggerRef}
        type="button"
        className={`nav-dropdown-trigger ${open ? 'is-open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {icon}
        <span className="nav-dropdown-label-text">{label}</span>
        <RiArrowDownSLine className="nav-dropdown-chevron" aria-hidden="true" />
      </button>

      <div className={`nav-dropdown-panel ${open ? 'is-open' : ''}`} role="menu" aria-label={`${label} menu`}>
        {typeof children === 'function' ? children(() => setOpen(false)) : children}
      </div>
    </div>
  );
}
