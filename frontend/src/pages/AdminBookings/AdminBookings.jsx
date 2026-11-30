import './AdminBookings.css';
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
import { displayValue, formatMoney, idOf, statusTone, titleCase } from '../../utils/admin.js';

const STATUSES = ['pending', 'confirmed', 'rejected', 'cancellation_requested', 'cancelled', 'completed', 'expired'];
const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: 'checkInDate', label: 'Check-in earliest' },
  { value: '-checkInDate', label: 'Check-in latest' },
  { value: 'status', label: 'Status' }
];

function bookingAmount(booking) {
  const amountMinor = booking?.priceSnapshot?.totalMinor;
  if (amountMinor === undefined || amountMinor === null) return '—';
  return formatMoney([{ amountMinor }], booking?.priceSnapshot?.currency);
}

export function AdminBookings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [bookings, setBookings] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const params = useMemo(() => ({
    page: Number(searchParams.get('page')) || 1,
    limit: Number(searchParams.get('limit')) || 10,
    status: searchParams.get('status') || '',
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
      const response = await api.get(`/admin/bookings${queryString(params)}`);
      setBookings(response.data?.bookings || []);
      setMeta(response.meta || null);
    } catch (err) {
      setError(err?.message || 'Unable to load bookings.');
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => { load(); }, [load]);

  const openBooking = async (booking) => {
    setSelected(booking);
    setDetailLoading(true);
    setNotice('');
    try {
      const response = await api.get(`/bookings/${idOf(booking)}`);
      setSelected(response.data?.booking || booking);
    } catch (err) {
      setNotice(err?.message || 'Unable to load the selected booking.');
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <section className="admin-bookings-page">
      <AdminPageHeader eyebrow="Booking management" title="Bookings" description="Review reservations from the existing admin bookings API." />

      <ErrorBanner error={error} onClose={() => setError('')} />
      <AdminNotice tone="error" onClose={() => setNotice('')}>{notice}</AdminNotice>

      <AdminPanel title="All bookings" subtitle="Date filters apply to booking creation dates, as provided by the API.">
        <div className="admin-bookings-toolbar">
          <select className="admin-input" value={params.status} onChange={(event) => updateParams({ status: event.target.value })} aria-label="Filter by booking status">
            <option value="">All statuses</option>
            {STATUSES.map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}
          </select>
          <input className="admin-input" type="date" value={params.from} onChange={(event) => updateParams({ from: event.target.value })} aria-label="Created from date" />
          <input className="admin-input" type="date" value={params.to} onChange={(event) => updateParams({ to: event.target.value })} aria-label="Created to date" />
          <select className="admin-input" value={params.sort} onChange={(event) => updateParams({ sort: event.target.value })} aria-label="Sort bookings">
            {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <button type="button" className="button small secondary" onClick={load} disabled={loading}>Refresh</button>
        </div>

        {loading ? <AdminSkeleton rows={6} /> : (
          <>
            <AdminDataTable
              columns={[
                { key: 'reference', label: 'Reference', className: 'cell-strong', render: (row) => <button type="button" className="admin-link-button" onClick={() => openBooking(row)}>{row.reference || idOf(row).slice(-8)}</button> },
                { key: 'property', label: 'Property', render: (row) => row.propertySnapshot?.title || '—' },
                { key: 'customer', label: 'Customer', render: (row) => idOf(row.customerId).slice(-8) || '—' },
                { key: 'dates', label: 'Stay', render: (row) => <span className="admin-booking-dates">{row.checkInDate || '—'} <span>→</span> {row.checkOutDate || '—'}</span> },
                { key: 'total', label: 'Quoted total', render: (row) => bookingAmount(row) },
                { key: 'payment', label: 'Payment state', render: (row) => <AdminBadge tone={statusTone(row.payment?.status)}>{titleCase(row.payment?.status)}</AdminBadge> },
                { key: 'status', label: 'Status', render: (row) => <AdminBadge tone={statusTone(row.status)}>{titleCase(row.status)}</AdminBadge> },
                { key: 'createdAt', label: 'Created', render: (row) => formatDateTime(row.createdAt), className: 'cell-nowrap' }
              ]}
              rows={bookings}
              empty="No bookings match these filters."
            />
            <Pagination meta={meta} page={params.page} onPage={(page) => updateParams({ page })} />
          </>
        )}
      </AdminPanel>

      <AdminModal
        open={Boolean(selected)}
        title="Booking details"
        description="Booking information returned by the existing API."
        onClose={() => setSelected(null)}
        footer={<button type="button" className="button secondary" onClick={() => setSelected(null)}>Close</button>}
      >
        {detailLoading ? <AdminSkeleton rows={4} /> : (
          <div className="admin-booking-detail">
            <div className="admin-booking-detail-head">
              <div><span>Reference</span><strong>{selected?.reference || '—'}</strong></div>
              <AdminBadge tone={statusTone(selected?.status)}>{titleCase(selected?.status)}</AdminBadge>
            </div>
            <dl>
              <div><dt>Property</dt><dd>{selected?.propertySnapshot?.title || '—'}</dd></div>
              <div><dt>Location</dt><dd>{selected?.propertySnapshot?.addressSummary || '—'}</dd></div>
              <div><dt>Check-in</dt><dd>{selected?.checkInDate || '—'}</dd></div>
              <div><dt>Check-out</dt><dd>{selected?.checkOutDate || '—'}</dd></div>
              <div><dt>Guests</dt><dd>{displayValue(selected?.guests)}</dd></div>
              <div><dt>Units</dt><dd>{displayValue(selected?.units)}</dd></div>
              <div><dt>Rental period</dt><dd>{titleCase(selected?.rentalPeriod)}</dd></div>
              <div><dt>Quoted total</dt><dd>{bookingAmount(selected)}</dd></div>
              <div><dt>Payment state</dt><dd>{titleCase(selected?.payment?.status)}</dd></div>
              <div><dt>Customer ID</dt><dd>{idOf(selected?.customerId) || '—'}</dd></div>
              <div><dt>Owner ID</dt><dd>{idOf(selected?.ownerId) || '—'}</dd></div>
              <div><dt>Created</dt><dd>{formatDateTime(selected?.createdAt)}</dd></div>
            </dl>
          </div>
        )}
      </AdminModal>
    </section>
  );
}
