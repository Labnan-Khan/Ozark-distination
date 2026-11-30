import './AdminAnalytics.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { api, queryString } from '../../api/client.js';
import {
  AdminBars,
  AdminDonut,
  AdminNotice,
  AdminPageHeader,
  AdminPanel,
  AdminSkeleton,
  AdminTabs
} from '../../components/AdminUI/AdminUI.jsx';
import { currentDateISO, daysAgoISO, titleCase } from '../../utils/admin.js';

const VIEWS = [
  { value: 'properties', label: 'Properties' },
  { value: 'users', label: 'Users' },
  { value: 'bookings', label: 'Bookings' }
];

export function AdminAnalytics() {
  const { stats, statsLoading, refreshStats } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const [reportRows, setReportRows] = useState([]);
  const [reportLoading, setReportLoading] = useState(true);
  const [error, setError] = useState('');

  const view = searchParams.get('view') || 'properties';
  const groupBy = searchParams.get('groupBy') || 'day';
  const from = searchParams.get('from') || daysAgoISO(30);
  const to = searchParams.get('to') || currentDateISO();

  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, String(value));
      else next.delete(key);
    });
    setSearchParams(next);
  };

  const loadReport = useCallback(async () => {
    setReportLoading(true);
    setError('');
    try {
      const response = await api.get(`/admin/reports/bookings${queryString({ from, to, groupBy, limit: 100 })}`);
      setReportRows(response.data?.rows || []);
    } catch (err) {
      setError(err?.message || 'Unable to load the booking report.');
    } finally {
      setReportLoading(false);
    }
  }, [from, to, groupBy]);

  useEffect(() => { loadReport(); }, [loadReport]);

  const propertySegments = useMemo(() => [
    { label: 'Approved', value: stats.properties.approved, color: '#40886c' },
    { label: 'Pending', value: stats.properties.pending, color: '#e0a33c' },
    { label: 'Rejected', value: stats.properties.rejected, color: '#d7655c' }
  ], [stats.properties.approved, stats.properties.pending, stats.properties.rejected]);

  const reportItems = useMemo(() => reportRows.map((row) => ({
    label: groupBy === 'day' ? row.key : (titleCase(row.key) || String(row.key)),
    value: Number(row.count || 0)
  })), [reportRows, groupBy]);

  if (statsLoading) {
    return <section className="admin-analytics-page"><AdminSkeleton rows={7} /></section>;
  }

  return (
    <section className="admin-analytics-page">
      <AdminPageHeader
        eyebrow="Analytics"
        title="Analytics"
        description="Charts use only data returned by existing V1 admin APIs."
        actions={<button type="button" className="button small secondary" onClick={() => { refreshStats(); loadReport(); }}>Refresh data</button>}
      />

      <AdminTabs tabs={VIEWS} value={view} onChange={(value) => updateParams({ view })} />

      <AdminNotice tone="error" onClose={() => setError('')}>{error}</AdminNotice>

      {view === 'properties' && (
        <>
          <div className="admin-analytics-columns">
            <AdminPanel title="Approval status" subtitle="Counts from admin property listings">
              <AdminDonut segments={propertySegments} label="Properties" />
            </AdminPanel>
            <AdminPanel title="Properties by category" subtitle="Counts from active categories">
              <AdminBars items={stats.categories.map((category, index) => ({
                label: category.name || titleCase(category.code),
                value: category.count,
                color: ['#40886c', '#6f9ec1', '#d0a24d', '#8d73b8'][index % 4]
              }))} />
            </AdminPanel>
          </div>
          <AdminPanel title="Listing status" subtitle="Published, draft and archived records">
            <AdminBars items={[
              { label: 'Published', value: stats.properties.published, color: '#40886c' },
              { label: 'Draft', value: stats.properties.draft, color: '#8d73b8' },
              { label: 'Archived', value: stats.properties.archived, color: '#9aa6a0' }
            ]} />
          </AdminPanel>
          <AdminPanel title="Submission trends" subtitle="Historical trend data">
            <div className="admin-unavailable">
              <strong>Not available from existing APIs</strong>
              <p>Property submission trends are omitted because no current endpoint exposes a time-series of submissions.</p>
            </div>
          </AdminPanel>
        </>
      )}

      {view === 'users' && (
        <>
          <AdminPanel title="Account overview" subtitle="Counts from admin user records">
            <AdminBars items={[
              { label: 'Total users', value: stats.users.total, color: '#40886c' },
              { label: 'Active users', value: stats.users.active, color: '#6f9ec1' },
              { label: 'Property owners', value: stats.users.owners, color: '#d0a24d' },
              { label: 'Customers', value: stats.users.customers, color: '#8d73b8' }
            ]} />
          </AdminPanel>
          <AdminPanel title="Role distribution" subtitle="Role counts are queried separately from the users API">
            <AdminDonut segments={[
              { label: 'Owners', value: stats.users.owners, color: '#40886c' },
              { label: 'Customers', value: stats.users.customers, color: '#6f9ec1' },
              { label: 'Other', value: Math.max(stats.users.total - stats.users.owners - stats.users.customers, 0), color: '#d0a24d' }
            ]} label="Users" />
          </AdminPanel>
        </>
      )}

      {view === 'bookings' && (
        <>
          <AdminPanel title="Booking status" subtitle="Counts from admin booking records">
            <AdminBars items={[
              { label: 'Pending', value: stats.bookings.pending, color: '#e0a33c' },
              { label: 'Confirmed', value: stats.bookings.confirmed, color: '#40886c' },
              { label: 'Completed', value: stats.bookings.completed, color: '#6f9ec1' },
              { label: 'Cancelled', value: stats.bookings.cancelled, color: '#d7655c' }
            ]} />
          </AdminPanel>
          <AdminPanel
            title="Booking activity report"
            subtitle="Grouped counts from the existing booking report endpoint."
          >
            <div className="admin-report-toolbar">
              <input className="admin-input" type="date" value={from} onChange={(event) => updateParams({ from: event.target.value })} aria-label="Report start date" />
              <input className="admin-input" type="date" value={to} onChange={(event) => updateParams({ to: event.target.value })} aria-label="Report end date" />
              <select className="admin-input" value={groupBy} onChange={(event) => updateParams({ groupBy: event.target.value })} aria-label="Group report by">
                <option value="day">By day</option>
                <option value="city">By city</option>
                <option value="category">By category</option>
              </select>
            </div>
            {reportLoading ? <AdminSkeleton rows={4} /> : <AdminBars items={reportItems} />}
          </AdminPanel>
          <AdminPanel title="Upcoming bookings" subtitle="Dedicated upcoming query">
            <div className="admin-unavailable">
              <strong>Not available from existing APIs</strong>
              <p>No endpoint provides an upcoming-booking filter. Use the booking management page with date filters instead.</p>
            </div>
          </AdminPanel>
        </>
      )}
    </section>
  );
}
