import './AdminUI.css';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

export function AdminNotice({ children, tone = 'success', onClose }) {
  if (!children) return null;
  return (
    <div className={`admin-notice ${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {onClose && (
        <button type="button" className="admin-notice-close" aria-label="Dismiss message" onClick={onClose}>×</button>
      )}
    </div>
  );
}

export function AdminTabs({ tabs, value, onChange }) {
  return (
    <div className="admin-tabs" role="tablist" aria-label="Status filters">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={value === tab.value}
          className={`admin-tab ${value === tab.value ? 'is-active' : ''}`}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function AdminPageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="admin-page-header">
      <div>
        {eyebrow && <span className="admin-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="admin-page-actions">{actions}</div>}
    </header>
  );
}

export function AdminPanel({ title, subtitle, actions, children, className = '' }) {
  return (
    <section className={`admin-panel ${className}`.trim()}>
      {(title || actions) && (
        <div className="admin-panel-head">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions && <div className="admin-panel-actions">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function AdminModal({ open, title, description, onClose, children, footer, size = 'md' }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="admin-modal-layer" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <div
        className={`admin-modal admin-modal-${size}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={panelRef}
        tabIndex={-1}
      >
        <div className="admin-modal-head">
          <div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <button type="button" className="admin-icon-button" aria-label="Close dialog" onClick={onClose}>×</button>
        </div>
        <div className="admin-modal-body">{children}</div>
        {footer && <div className="admin-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function AdminStatCard({ icon: Icon, label, value, description, to, tone = 'default', featured = false }) {
  const content = (
    <>
      <span className={`admin-stat-icon ${tone}`} aria-hidden="true">{Icon && <Icon />}</span>
      <span className="admin-stat-copy">
        <span className="admin-stat-label">{label}</span>
        <span className="admin-stat-value">{value}</span>
        <span className="admin-stat-description">{description}</span>
      </span>
    </>
  );

  const className = `admin-stat-card ${featured ? 'is-featured' : ''}`;
  return to
    ? <Link className={className} to={to}>{content}</Link>
    : <div className={className}>{content}</div>;
}

export function AdminDonut({ segments = [], total, label = 'Total' }) {
  const sum = segments.reduce((acc, segment) => acc + Number(segment.value || 0), 0);
  const denominator = Number(total) || sum;
  let cursor = 0;
  const stops = denominator > 0
    ? segments.map((segment) => {
      const start = cursor;
      cursor += (Number(segment.value || 0) / denominator) * 100;
      return `${segment.color} ${start}% ${cursor}%`;
    })
    : [];
  const background = stops.length ? `conic-gradient(${stops.join(', ')})` : '#eef2f0';

  return (
    <div className="admin-donut">
      <div className="admin-donut-ring" style={{ background }} aria-hidden="true">
        <div className="admin-donut-center">
          <strong>{denominator}</strong>
          <span>{label}</span>
        </div>
      </div>
      <div className="admin-donut-legend">
        {segments.map((segment) => (
          <div className="admin-legend-row" key={segment.label}>
            <span className="admin-legend-dot" style={{ background: segment.color }} />
            <span>{segment.label}</span>
            <strong>{segment.value}</strong>
          </div>
        ))}
        {!segments.length && <p className="admin-muted">No data available</p>}
      </div>
    </div>
  );
}

export function AdminBars({ items = [] }) {
  const max = Math.max(...items.map((item) => Number(item.value || 0)), 1);
  return (
    <div className="admin-bars">
      {items.map((item) => (
        <div className="admin-bar-row" key={item.label}>
          <div className="admin-bar-head">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
          <div className="admin-bar-track">
            <span
              className="admin-bar-fill"
              style={{ width: `${(Number(item.value || 0) / max) * 100}%`, background: item.color || 'var(--accent)' }}
            />
          </div>
        </div>
      ))}
      {!items.length && <p className="admin-muted">No data available</p>}
    </div>
  );
}

export function AdminDataTable({ columns = [], rows = [], empty = 'No records found.', loading = false }) {
  if (loading) return <div className="admin-skeleton" aria-label="Loading">Loading data…</div>;
  if (!rows.length) return <div className="admin-empty">{empty}</div>;

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            {columns.map((column) => <th key={column.key}>{column.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id || row._id || index}>
              {columns.map((column) => (
                <td key={column.key} className={column.className || ''}>
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminBadge({ children, tone = 'neutral' }) {
  return <span className={`admin-badge ${tone}`}>{children}</span>;
}

export function AdminSkeleton({ rows = 4 }) {
  return (
    <div className="admin-skeleton-list" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => <span key={index} />)}
    </div>
  );
}
