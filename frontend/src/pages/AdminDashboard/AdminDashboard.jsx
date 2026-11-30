import './AdminDashboard.css';
import { Link, useOutletContext } from 'react-router-dom';
import {
  RiCalendarCheckLine,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiFileList3Line,
  RiHistoryLine,
  RiTeamLine,
  RiTimeLine,
  RiUserLine,
  RiUserStarLine
} from 'react-icons/ri';
import {
  AdminBadge,
  AdminBars,
  AdminDataTable,
  AdminDonut,
  AdminPageHeader,
  AdminPanel,
  AdminSkeleton,
  AdminStatCard
} from '../../components/AdminUI/AdminUI.jsx';
import { formatDateTime } from '../../components/ui/ui.jsx';
import { addressLine, idOf, statusTone, titleCase } from '../../utils/admin.js';

export function AdminDashboard() {
  const { stats, statsLoading, refreshStats } = useOutletContext();

  if (statsLoading) {
    return (
      <section className="admin-dashboard-page">
        <AdminSkeleton rows={7} />
      </section>
    );
  }

  const propertySegments = [
    { label: 'Approved', value: stats.properties.approved, color: '#40886c' },
    { label: 'Pending', value: stats.properties.pending, color: '#e0a33c' },
    { label: 'Rejected', value: stats.properties.rejected, color: '#d7655c' }
  ];

  return (
    <section className="admin-dashboard-page">
      <AdminPageHeader
        eyebrow="Platform overview"
        title="Dashboard"
        description="A live view of listings, users, bookings and platform activity."
        actions={<button type="button" className="button small secondary" onClick={refreshStats}>Refresh data</button>}
      />

      <div className="admin-stat-section">
        <div className="admin-stat-section-title"><span>Properties</span><Link to="/admin/properties?approvalStatus=pending">Manage approvals →</Link></div>
        <div className="admin-stat-grid admin-stat-grid-4">
          <AdminStatCard icon={RiFileList3Line} label="Total properties" value={stats.properties.total} description="All records in admin listings" to="/admin/properties" />
          <AdminStatCard icon={RiCheckboxCircleLine} label="Published" value={stats.properties.published} description="Visible in public search" to="/admin/properties?listingStatus=published" tone="green" />
          <AdminStatCard icon={RiTimeLine} label="Pending approvals" value={stats.properties.pending} description="Waiting for your review" to="/admin/properties?approvalStatus=pending" tone="amber" featured />
          <AdminStatCard icon={RiCloseCircleLine} label="Rejected" value={stats.properties.rejected} description="Declined submissions" to="/admin/properties?approvalStatus=rejected" tone="red" />
        </div>
      </div>

      <div className="admin-stat-section">
        <div className="admin-stat-section-title"><span>Users</span><Link to="/admin/users">View users →</Link></div>
        <div className="admin-stat-grid admin-stat-grid-3">
          <AdminStatCard icon={RiTeamLine} label="Total users" value={stats.users.total} description="Registered accounts" to="/admin/users" tone="blue" />
          <AdminStatCard icon={RiCheckboxCircleLine} label="Active users" value={stats.users.active} description="Accounts in active state" to="/admin/users?accountStatus=active" tone="green" />
          <AdminStatCard icon={RiUserStarLine} label="Property owners" value={stats.users.owners} description="Accounts with owner role" to="/admin/users?role=owner" tone="purple" />
        </div>
      </div>

      <div className="admin-stat-section">
        <div className="admin-stat-section-title"><span>Bookings</span><Link to="/admin/bookings">View bookings →</Link></div>
        <div className="admin-stat-grid admin-stat-grid-4">
          <AdminStatCard icon={RiCalendarCheckLine} label="Total bookings" value={stats.bookings.total} description="All booking records" to="/admin/bookings" tone="blue" />
          <AdminStatCard icon={RiTimeLine} label="Pending" value={stats.bookings.pending} description="Awaiting approval" to="/admin/bookings?status=pending" tone="amber" />
          <AdminStatCard icon={RiCheckboxCircleLine} label="Confirmed" value={stats.bookings.confirmed} description="Approved reservations" to="/admin/bookings?status=confirmed" tone="green" />
          <AdminStatCard icon={RiCheckboxCircleLine} label="Completed" value={stats.bookings.completed} description="Finished stays" to="/admin/bookings?status=completed" tone="purple" />
        </div>
      </div>

      <div className="admin-dashboard-columns">
        <AdminPanel title="Property status distribution" subtitle="Based on approval status from admin listings">
          <AdminDonut segments={propertySegments} label="Properties" />
        </AdminPanel>
        <AdminPanel title="Properties by category" subtitle="Counts from active listing categories">
          <AdminBars items={stats.categories.map((category, index) => ({
            label: category.name || titleCase(category.code),
            value: category.count,
            color: ['#40886c', '#6f9ec1', '#d0a24d', '#8d73b8'][index % 4]
          }))} />
        </AdminPanel>
      </div>

      <AdminPanel title="User overview" subtitle="Counts from admin user records">
        <div className="admin-inline-metrics">
          <div><RiTeamLine /><span>Total</span><strong>{stats.users.total}</strong></div>
          <div><RiUserStarLine /><span>Owners</span><strong>{stats.users.owners}</strong></div>
          <div><RiUserLine /><span>Customers</span><strong>{stats.users.customers}</strong></div>
          <div><RiCheckboxCircleLine /><span>Active</span><strong>{stats.users.active}</strong></div>
        </div>
      </AdminPanel>

      <div className="admin-dashboard-columns">
        <AdminPanel title="Recently submitted properties" subtitle="Latest five admin property records">
          <AdminDataTable
            columns={[
              { key: 'title', label: 'Property', className: 'cell-strong', render: (row) => <Link to={`/properties/${idOf(row)}`}>{row.title}</Link> },
              { key: 'category', label: 'Category', render: (row) => row.categorySnapshot?.name || '—' },
              { key: 'location', label: 'Location', render: (row) => addressLine(row.address) },
              { key: 'status', label: 'Status', render: (row) => <AdminBadge tone={statusTone(row.approvalStatus)}>{titleCase(row.approvalStatus)}</AdminBadge> },
              { key: 'createdAt', label: 'Submitted', render: (row) => formatDateTime(row.submittedAt || row.createdAt) }
            ]}
            rows={stats.recentProperties}
            empty="No property records available."
          />
        </AdminPanel>
        <AdminPanel title="Recent registrations" subtitle="Latest five user accounts">
          <AdminDataTable
            columns={[
              { key: 'fullName', label: 'User', className: 'cell-strong' },
              { key: 'roles', label: 'Role', render: (row) => <AdminBadge tone={statusTone(row.roles?.[0])}>{titleCase(row.roles?.[0])}</AdminBadge> },
              { key: 'status', label: 'Status', render: (row) => <AdminBadge tone={statusTone(row.accountStatus)}>{titleCase(row.accountStatus)}</AdminBadge> },
              { key: 'createdAt', label: 'Joined', render: (row) => formatDateTime(row.createdAt) }
            ]}
            rows={stats.recentUsers}
            empty="No user records available."
          />
        </AdminPanel>
      </div>

      <div className="admin-dashboard-columns">
        <AdminPanel title="Recent bookings" subtitle="Latest five booking records">
          <AdminDataTable
            columns={[
              { key: 'reference', label: 'Reference', className: 'cell-strong' },
              { key: 'property', label: 'Property', render: (row) => row.propertySnapshot?.title || '—' },
              { key: 'dates', label: 'Dates', render: (row) => `${row.checkInDate || '—'} → ${row.checkOutDate || '—'}` },
              { key: 'status', label: 'Status', render: (row) => <AdminBadge tone={statusTone(row.status)}>{titleCase(row.status)}</AdminBadge> },
              { key: 'createdAt', label: 'Created', render: (row) => formatDateTime(row.createdAt) }
            ]}
            rows={stats.recentBookings}
            empty="No booking records available."
          />
        </AdminPanel>
        <AdminPanel title="Recent activity" subtitle="Latest audited platform actions" actions={<Link className="admin-text-link" to="/admin/activity">All logs →</Link>}>
          <div className="admin-activity-list">
            {stats.activity.length === 0 && <div className="admin-empty">No activity logs available.</div>}
            {stats.activity.map((log) => (
              <div className="admin-activity-item" key={log.id || log._id}>
                <span className="admin-activity-icon"><RiHistoryLine /></span>
                <div>
                  <strong>{titleCase(log.action)}</strong>
                  <p>{titleCase(log.entityType)} · {log.entityId ? String(log.entityId).slice(-8) : '—'}</p>
                </div>
                <time>{formatDateTime(log.createdAt)}</time>
              </div>
            ))}
          </div>
        </AdminPanel>
      </div>
    </section>
  );
}
