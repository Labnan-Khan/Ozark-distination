import './AdminUsers.css';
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

const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: 'fullName', label: 'Name A–Z' },
  { value: 'email', label: 'Email A–Z' },
  { value: 'accountStatus', label: 'Account status' }
];

export function AdminUsers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const params = useMemo(() => ({
    page: Number(searchParams.get('page')) || 1,
    limit: Number(searchParams.get('limit')) || 10,
    role: searchParams.get('role') || '',
    accountStatus: searchParams.get('accountStatus') || '',
    q: searchParams.get('q') || '',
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
      const response = await api.get(`/admin/users${queryString(params)}`);
      setUsers(response.data?.users || []);
      setMeta(response.meta || null);
    } catch (err) {
      setError(err?.message || 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => { load(); }, [load]);

  const openUser = async (user) => {
    setSelected(user);
    setDetailLoading(true);
    setNotice('');
    try {
      const response = await api.get(`/admin/users/${idOf(user)}`);
      setSelected(response.data?.user || user);
    } catch (err) {
      setNotice(err?.message || 'Unable to load the selected user.');
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <section className="admin-users-page">
      <AdminPageHeader eyebrow="User management" title="Users" description="Browse registered accounts and their current status." />

      <ErrorBanner error={error} onClose={() => setError('')} />
      <AdminNotice tone="error" onClose={() => setNotice('')}>{notice}</AdminNotice>

      <AdminPanel title="All users" subtitle="Search and filters are handled by the existing admin users API.">
        <form
          className="admin-users-toolbar"
          onSubmit={(event) => {
            event.preventDefault();
            updateParams({ q: searchInput.trim() });
          }}
        >
          <input
            className="admin-input"
            type="search"
            placeholder="Search name, email or phone"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            aria-label="Search users"
          />
          <select className="admin-input" value={params.role} onChange={(event) => updateParams({ role: event.target.value })} aria-label="Filter by role">
            <option value="">All roles</option>
            <option value="owner">Owners</option>
            <option value="customer">Customers</option>
            <option value="admin">Admins</option>
          </select>
          <select className="admin-input" value={params.accountStatus} onChange={(event) => updateParams({ accountStatus: event.target.value })} aria-label="Filter by account status">
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="deactivated">Deactivated</option>
            <option value="pending_deletion">Pending deletion</option>
            <option value="deleted">Deleted</option>
          </select>
          <select className="admin-input" value={params.sort} onChange={(event) => updateParams({ sort: event.target.value })} aria-label="Sort users">
            {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <button type="submit" className="button small">Search</button>
          <button type="button" className="button small secondary" onClick={load} disabled={loading}>Refresh</button>
        </form>

        {loading ? <AdminSkeleton rows={6} /> : (
          <>
            <AdminDataTable
              columns={[
                { key: 'fullName', label: 'User', className: 'cell-strong', render: (row) => <button type="button" className="admin-link-button" onClick={() => openUser(row)}>{row.fullName || 'Unnamed user'}</button> },
                { key: 'email', label: 'Email' },
                { key: 'phone', label: 'Phone', render: (row) => row.phone || '—' },
                {
                  key: 'roles',
                  label: 'Roles',
                  render: (row) => (row.roles || []).map((role) => <AdminBadge key={role} tone={statusTone(role)}>{titleCase(role)}</AdminBadge>)
                },
                { key: 'status', label: 'Status', render: (row) => <AdminBadge tone={statusTone(row.accountStatus)}>{titleCase(row.accountStatus)}</AdminBadge> },
                {
                  key: 'verified',
                  label: 'Email',
                  render: (row) => row.emailVerifiedAt ? <AdminBadge tone="green">Verified</AdminBadge> : <AdminBadge>Unverified</AdminBadge>
                },
                { key: 'createdAt', label: 'Joined', render: (row) => formatDateTime(row.createdAt), className: 'cell-nowrap' }
              ]}
              rows={users}
              empty="No users match these filters."
            />
            <Pagination meta={meta} page={params.page} onPage={(page) => updateParams({ page })} />
          </>
        )}
      </AdminPanel>

      <AdminModal
        open={Boolean(selected)}
        title="User details"
        description="Information returned by the existing admin user endpoint."
        onClose={() => setSelected(null)}
        footer={<button type="button" className="button secondary" onClick={() => setSelected(null)}>Close</button>}
      >
        {detailLoading ? <AdminSkeleton rows={4} /> : (
          <div className="admin-user-detail">
            <div className="admin-user-detail-head">
              <span>{(selected?.fullName || 'U').slice(0, 2).toUpperCase()}</span>
              <div>
                <strong>{selected?.fullName || 'Unnamed user'}</strong>
                <small>{selected?.email || '—'}</small>
              </div>
            </div>
            <dl>
              <div><dt>User ID</dt><dd>{idOf(selected)}</dd></div>
              <div><dt>Phone</dt><dd>{selected?.phone || '—'}</dd></div>
              <div><dt>Roles</dt><dd>{(selected?.roles || []).map(titleCase).join(', ') || '—'}</dd></div>
              <div><dt>Account status</dt><dd>{titleCase(selected?.accountStatus)}</dd></div>
              <div><dt>Email verified</dt><dd>{selected?.emailVerifiedAt ? formatDateTime(selected.emailVerifiedAt) : 'No'}</dd></div>
              <div><dt>Preferences</dt><dd>{displayValue(selected?.preferences)}</dd></div>
              <div><dt>Created</dt><dd>{formatDateTime(selected?.createdAt)}</dd></div>
              <div><dt>Updated</dt><dd>{formatDateTime(selected?.updatedAt)}</dd></div>
            </dl>
          </div>
        )}
      </AdminModal>
    </section>
  );
}
