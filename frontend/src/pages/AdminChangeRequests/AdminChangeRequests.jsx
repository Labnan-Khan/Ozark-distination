import './AdminChangeRequests.css';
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
  AdminSkeleton,
  AdminTabs
} from '../../components/AdminUI/AdminUI.jsx';
import { ErrorBanner, Pagination, formatDateTime } from '../../components/ui/ui.jsx';
import { displayValue, idOf, statusTone, titleCase } from '../../utils/admin.js';

const TABS = [
  { value: '', label: 'All requests' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
  { value: 'expired', label: 'Expired' }
];

export function AdminChangeRequests() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [dialog, setDialog] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [formNote, setFormNote] = useState('');
  const [formReason, setFormReason] = useState('');

  const params = useMemo(() => ({
    page: Number(searchParams.get('page')) || 1,
    limit: Number(searchParams.get('limit')) || 10,
    status: searchParams.get('status') || '',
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
      const response = await api.get(`/admin/properties/change-requests${queryString(params)}`);
      setRequests(response.data?.requests || []);
      setMeta(response.meta || null);
    } catch (err) {
      setError(err?.message || 'Unable to load change requests.');
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => { load(); }, [load]);

  const openDialog = async (nextDialog) => {
    setNotice('');
    setError('');
    setDetail(null);
    setFormNote('');
    setFormReason('');
    setDialog(nextDialog);
    if (nextDialog.action) return;
    setDetailLoading(true);
    try {
      const response = await api.get(`/admin/properties/change-requests/${nextDialog.id}`);
      setDetail(response.data?.request);
    } catch (err) {
      setError(err?.message || 'Unable to load the change request.');
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDialog = () => {
    setDialog(null);
    setDetail(null);
    setFormNote('');
    setFormReason('');
  };

  const confirmReview = async () => {
    const reason = formReason.trim();
    if (dialog.action === 'reject' && !reason) {
      setError('A rejection reason is required.');
      return;
    }
    setBusyId(dialog.id);
    setError('');
    try {
      const body = dialog.action === 'approve' ? { note: formNote.trim() || null } : { reason };
      await api.post(`/admin/properties/change-requests/${dialog.id}/${dialog.action}`, body);
      setNotice(`Change request ${dialog.action === 'approve' ? 'approved and applied' : 'rejected'}.`);
      closeDialog();
      await load();
    } catch (err) {
      setError(err?.message || 'Unable to review the change request.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <section className="admin-change-requests-page">
      <AdminPageHeader eyebrow="Property management" title="Change requests" description="Review owner-submitted edits to approved listings." />

      <ErrorBanner error={error} onClose={() => setError('')} />
      <AdminNotice onClose={() => setNotice('')}>{notice}</AdminNotice>

      <AdminPanel title="Requests" subtitle="Pending edits are applied through the existing review endpoints.">
        <div className="admin-change-toolbar">
          <AdminTabs tabs={TABS} value={params.status} onChange={(status) => updateParams({ status })} />
          <button type="button" className="button small secondary" onClick={load} disabled={loading}>Refresh</button>
        </div>
        {loading ? <AdminSkeleton rows={5} /> : (
          <>
            <AdminDataTable
              columns={[
                { key: 'property', label: 'Property', render: (row) => idOf(row.propertyId).slice(-8) || '—' },
                { key: 'owner', label: 'Owner', render: (row) => idOf(row.ownerId).slice(-8) || '—' },
                { key: 'reason', label: 'Reason', render: (row) => row.reason || '—' },
                { key: 'changes', label: 'Changes', render: (row) => row.changeSummary?.length || 0 },
                { key: 'status', label: 'Status', render: (row) => <AdminBadge tone={statusTone(row.status)}>{titleCase(row.status)}</AdminBadge> },
                { key: 'createdAt', label: 'Submitted', render: (row) => formatDateTime(row.createdAt), className: 'cell-nowrap' },
                {
                  key: 'action',
                  label: 'Action',
                  render: (row) => (
                    <button type="button" className="button small" onClick={() => openDialog({ type: 'change', id: idOf(row), request: row })}>Review</button>
                  )
                }
              ]}
              rows={requests}
              empty="No change requests match this filter."
            />
            <Pagination meta={meta} page={params.page} onPage={(page) => updateParams({ page })} />
          </>
        )}
      </AdminPanel>

      <AdminModal
        open={Boolean(dialog)}
        title={dialog?.action === 'approve' ? 'Approve change request' : dialog?.action === 'reject' ? 'Reject change request' : 'Review change request'}
        description="Fields and snapshots are shown exactly as returned by the API."
        onClose={closeDialog}
        size={dialog?.action ? 'md' : 'lg'}
        footer={dialog?.action ? (
          <>
            <button type="button" className="button secondary" onClick={closeDialog} disabled={busyId === dialog.id}>Cancel</button>
            <button type="button" className={`button ${dialog.action === 'reject' ? 'danger' : ''}`} onClick={confirmReview} disabled={busyId === dialog.id}>
              {busyId === dialog.id ? 'Submitting…' : `Confirm ${dialog.action}`}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="button secondary" onClick={closeDialog}>Close</button>
            {detail?.status === 'pending' && (
              <>
                <button type="button" className="button danger" onClick={() => openDialog({ ...dialog, action: 'reject' })}>Reject</button>
                <button type="button" className="button" onClick={() => openDialog({ ...dialog, action: 'approve' })}>Approve</button>
              </>
            )}
          </>
        )}
      >
        {detailLoading && <AdminSkeleton rows={5} />}
        {!dialog?.action && !detailLoading && detail && (
          <div className="admin-change-detail">
            <div className="admin-change-detail-head">
              <AdminBadge tone={statusTone(detail.status)}>{titleCase(detail.status)}</AdminBadge>
              <p>{detail.reason || 'No reason provided.'}</p>
            </div>
            <dl className="admin-change-meta">
              <div><dt>Property</dt><dd>{idOf(detail.propertyId)}</dd></div>
              <div><dt>Owner</dt><dd>{idOf(detail.ownerId)}</dd></div>
              <div><dt>Submitted</dt><dd>{formatDateTime(detail.createdAt)}</dd></div>
            </dl>
            <h4>Requested changes</h4>
            {detail.changeSummary?.length ? (
              <div className="admin-table-wrap">
                <table className="admin-table admin-change-table">
                  <thead><tr><th>Field</th><th>Before</th><th>After</th></tr></thead>
                  <tbody>
                    {detail.changeSummary.map((change, index) => (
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
        )}
        {dialog?.action && (
          <div className="admin-confirm-body">
            {dialog.action === 'approve' ? (
              <>
                <label htmlFor="admin-change-note">Note (optional)</label>
                <textarea id="admin-change-note" className="admin-input" rows="4" maxLength="1000" value={formNote} onChange={(event) => setFormNote(event.target.value)} />
              </>
            ) : (
              <>
                <label htmlFor="admin-change-reason">Rejection reason <span aria-hidden="true">*</span></label>
                <textarea id="admin-change-reason" className="admin-input" rows="4" maxLength="1000" value={formReason} onChange={(event) => setFormReason(event.target.value)} />
                <small>Required by the existing review endpoint.</small>
              </>
            )}
          </div>
        )}
      </AdminModal>
    </section>
  );
}
