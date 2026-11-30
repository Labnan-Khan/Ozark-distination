import './AdminActivity.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, queryString } from '../../api/client.js';
import {
  AdminBadge,
  AdminDataTable,
  AdminModal,
  AdminNotice,
  AdminPageHeader,
  AdminPanel,
  AdminSkeleton
} from '../../components/AdminUI/AdminUI.jsx';
import { ErrorBanner, Pagination, formatDateTime } from '../../components/ui/ui.jsx';
import { displayValue, idOf, statusTone, titleCase } from '../../utils/admin.js';

export function AdminActivity() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState(null);

  const params = useMemo(() => ({
    page: Number(searchParams.get('page')) || 1,
    limit: Number(searchParams.get('limit')) || 10,
    action: searchParams.get('action') || '',
    entityType: searchParams.get('entityType') || '',
    from: searchParams.get('from') || '',
    to: searchParams.get('to') || '',
    sort: searchParams.get('sort') || '-createdAt'
  }), [searchParams]);

  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, String(value));
      else next.delete(key);
    });
    if (!Object.prototype.hasOwnProperty.call(changes, 'page')) next.delete('page');
    setSearchParams(next);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`/admin/audit-logs${queryString(params)}`);
      setLogs(response.data?.logs || []);
      setMeta(response.meta || null);
    } catch (err) {
      setError(err?.message || 'Unable to load activity logs.');
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => { load(); }, [load]);

  const openLog = (log) => {
    setNotice('');
    setSelected(log);
  };

  return (
    <section className="admin-activity-page">
      <AdminPageHeader eyebrow="System" title="Activity logs" description="Audited actions from the existing admin activity endpoint." />

      <ErrorBanner error={error} onClose={() => setError('')} />
      <AdminNotice tone="error" onClose={() => setNotice('')}>{notice}</AdminNotice>

      <AdminPanel title="Recent activity" subtitle="Filter by action, entity type and date range.">
        <div className="admin-activity-toolbar">
          <input className="admin-input" type="search" placeholder="Action" value={params.action} onChange={(event) => updateParams({ action: event.target.value })} aria-label="Filter by action" />
          <input className="admin-input" type="search" placeholder="Entity type" value={params.entityType} onChange={(event) => updateParams({ entityType: event.target.value })} aria-label="Filter by entity type" />
          <input className="admin-input" type="date" value={params.from} onChange={(event) => updateParams({ from: event.target.value })} aria-label="From date" />
          <input className="admin-input" type="date" value={params.to} onChange={(event) => updateParams({ to: event.target.value })} aria-label="To date" />
          <button type="button" className="button small secondary" onClick={load} disabled={loading}>Refresh</button>
        </div>

        {loading ? <AdminSkeleton rows={6} /> : (
          <>
            <AdminDataTable
              columns={[
                { key: 'action', label: 'Action', className: 'cell-strong', render: (row) => <button type="button" className="admin-link-button" onClick={() => openLog(row)}>{titleCase(row.action)}</button> },
                { key: 'actor', label: 'Actor', render: (row) => `${titleCase(row.actorRole)} · ${idOf(row.actorId).slice(-8)}` },
                { key: 'entity', label: 'Entity', render: (row) => `${titleCase(row.entityType)} · ${idOf(row.entityId).slice(-8)}` },
                { key: 'reason', label: 'Reason', render: (row) => row.reason || '—' },
                { key: 'createdAt', label: 'When', render: (row) => formatDateTime(row.createdAt), className: 'cell-nowrap' }
              ]}
              rows={logs}
              empty="No activity logs match these filters."
            />
            <Pagination meta={meta} page={params.page} onPage={(page) => updateParams({ page })} />
          </>
        )}
      </AdminPanel>

      <AdminModal
        open={Boolean(selected)}
        title="Activity detail"
        description="Before and after values captured by the audit service."
        onClose={() => setSelected(null)}
        footer={<button type="button" className="button secondary" onClick={() => setSelected(null)}>Close</button>}
      >
        <div className="admin-activity-detail">
            <div className="admin-activity-detail-head">
              <AdminBadge tone={statusTone(selected?.actorRole)}>{titleCase(selected?.actorRole)}</AdminBadge>
              <strong>{titleCase(selected?.action)}</strong>
            </div>
            <dl className="admin-activity-meta">
              <div><dt>Entity</dt><dd>{titleCase(selected?.entityType)}</dd></div>
              <div><dt>Entity ID</dt><dd>{idOf(selected?.entityId) || '—'}</dd></div>
              <div><dt>Created</dt><dd>{formatDateTime(selected?.createdAt)}</dd></div>
              <div><dt>Reason</dt><dd>{selected?.reason || '—'}</dd></div>
            </dl>
            <h4>Change summary</h4>
            {selected?.changeSummary?.length ? (
              <div className="admin-table-wrap">
                <table className="admin-table admin-activity-table">
                  <thead><tr><th>Field</th><th>Before</th><th>After</th></tr></thead>
                  <tbody>
                    {selected.changeSummary.map((change, index) => (
                      <tr key={`${change.field}-${index}`}>
                        <td className="cell-strong">{titleCase(change.field)}</td>
                        <td>{displayValue(change.before)}</td>
                        <td>{displayValue(change.after)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <div className="admin-empty">No field-level change summary was recorded.</div>}
        </div>
      </AdminModal>
    </section>
  );
}
