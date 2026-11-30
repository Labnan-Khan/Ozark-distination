import './AdminProperties.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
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
import { addressLine, displayValue, formatMoney, idOf, mediaUrl, statusTone, titleCase } from '../../utils/admin.js';

const TABS = [
  { value: 'all', label: 'All properties' },
  { value: 'published', label: 'Published' },
  { value: 'pending', label: 'Pending' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' }
];

const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: '-updatedAt', label: 'Recently updated' },
  { value: '-submittedAt', label: 'Recently submitted' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'price', label: 'Price low to high' },
  { value: '-price', label: 'Price high to low' }
];

async function safeGet(path) {
  try {
    return await api.get(path);
  } catch {
    return {};
  }
}

function attributeValue(attribute) {
  return attribute?.stringValue
    ?? attribute?.numberValue
    ?? attribute?.booleanValue
    ?? attribute?.dateValue
    ?? attribute?.arrayValue?.[0]
    ?? '—';
}

function coverOf(mediaItems) {
  return mediaItems.find((item) => item?.isCover) || mediaItems[0] || null;
}

function PropertyGallery({ media = [], title }) {
  const [index, setIndex] = useState(0);
  const [fullSize, setFullSize] = useState(false);
  const images = media
    .map((item) => ({ src: item?.secureUrl || item?.url, alt: item?.altText || title || 'Property image' }))
    .filter((item) => item.src);

  useEffect(() => { setIndex(0); setFullSize(false); }, [media.length]);

  if (!images.length) {
    return <div className="admin-gallery-empty">No images available for this property.</div>;
  }

  const current = images[Math.min(index, images.length - 1)];
  return (
    <div className="admin-gallery">
      <button type="button" className="admin-gallery-main" onClick={() => setFullSize(true)} aria-label="View full-size image">
        <img src={current.src} alt={current.alt} />
        <span>View full size</span>
      </button>
      {images.length > 1 && (
        <div className="admin-gallery-thumbs">
          {images.map((image, imageIndex) => (
            <button
              type="button"
              key={`${image.src}-${imageIndex}`}
              className={imageIndex === index ? 'is-active' : ''}
              onClick={() => setIndex(imageIndex)}
              aria-label={`Show image ${imageIndex + 1}`}
            >
              <img src={image.src} alt="" />
            </button>
          ))}
        </div>
      )}
      {fullSize && (
        <div className="admin-lightbox" role="dialog" aria-modal="true" aria-label="Full-size property image">
          <button type="button" className="admin-lightbox-close" onClick={() => setFullSize(false)} aria-label="Close image">×</button>
          {images.length > 1 && (
            <button
              type="button"
              className="admin-lightbox-nav prev"
              aria-label="Previous image"
              onClick={() => setIndex((value) => (value - 1 + images.length) % images.length)}
            >‹</button>
          )}
          <img src={current.src} alt={current.alt} />
          {images.length > 1 && (
            <button
              type="button"
              className="admin-lightbox-nav next"
              aria-label="Next image"
              onClick={() => setIndex((value) => (value + 1) % images.length)}
            >›</button>
          )}
          <span className="admin-lightbox-count">{index + 1} / {images.length}</span>
        </div>
      )}
    </div>
  );
}

function ReviewContent({ detail }) {
  const property = detail?.property;
  const owner = detail?.owner || {};
  const media = detail?.media || [];
  const coordinates = property?.location?.coordinates;
  const history = detail?.approvalHistory || [];
  const amenities = property?.amenitySnapshot || [];

  if (!property) {
    return <AdminSkeleton rows={4} />;
  }

  return (
    <div className="admin-review">
      <PropertyGallery media={media} title={property.title} />

      <div className="admin-review-grid">
        <div>
          <h4>Property details</h4>
          <p className="admin-review-description">{property.description || 'No description provided.'}</p>
          <div className="admin-review-facts">
            <span><small>Category</small><strong>{property.categorySnapshot?.name || '—'}</strong></span>
            <span><small>Bedrooms</small><strong>{displayValue(property.attributes?.find((item) => item.key === 'bedrooms') && attributeValue(property.attributes.find((item) => item.key === 'bedrooms')))}</strong></span>
            <span><small>Bathrooms</small><strong>{displayValue(property.attributes?.find((item) => item.key === 'bathrooms') && attributeValue(property.attributes.find((item) => item.key === 'bathrooms')))}</strong></span>
            <span><small>Guest capacity</small><strong>{displayValue(property.attributes?.find((item) => ['guestcapacity', 'maxguests', 'guests'].includes(item.key)) && attributeValue(property.attributes.find((item) => ['guestcapacity', 'maxguests', 'guests'].includes(item.key))))}</strong></span>
          </div>

          <h4>Attributes</h4>
          <div className="admin-review-attributes">
            {(property.attributes || []).map((attribute) => (
              <span key={attribute.key}><small>{titleCase(attribute.key)}</small><strong>{displayValue(attributeValue(attribute))}</strong></span>
            ))}
            {!property.attributes?.length && <p className="admin-muted">No attributes recorded.</p>}
          </div>

          <h4>Pricing</h4>
          <p className="admin-review-price">
            <strong>{formatMoney(property.pricing?.rates, property.pricing?.currency)}</strong>
            <span> / {titleCase(property.pricing?.defaultPeriod || 'monthly')}</span>
          </p>
          <p className="admin-muted">Rental periods: {(property.rentalPeriods || []).map(titleCase).join(', ') || '—'}</p>

          <h4>Amenities</h4>
          <div className="admin-review-chips">
            {amenities.map((amenity) => <span key={amenity.id || amenity._id}>{amenity.name || titleCase(amenity.code)}</span>)}
            {!amenities.length && <p className="admin-muted">No amenities selected.</p>}
          </div>
        </div>

        <div>
          <h4>Location</h4>
          <p>{addressLine(property.address)}</p>
          {coordinates?.[0] !== undefined && coordinates?.[1] !== undefined && (
            <iframe
              className="admin-review-map"
              title="Property location"
              loading="lazy"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${coordinates[0] - 0.02}%2C${coordinates[1] - 0.02}%2C${coordinates[0] + 0.02}%2C${coordinates[1] + 0.02}&layer=mapnik&marker=${coordinates[1]}%2C${coordinates[0]}`}
            />
          )}

          <h4>Owner</h4>
          <div className="admin-review-owner">
            <strong>{property.ownerSnapshot?.fullName || owner.fullName || '—'}</strong>
            {owner.email && <span>{owner.email}</span>}
            {owner.phone && <span>{owner.phone}</span>}
            {owner.emailVerifiedAt && <AdminBadge tone="green">Email verified</AdminBadge>}
          </div>

          <h4>Submission</h4>
          <div className="admin-review-facts">
            <span><small>Submitted</small><strong>{formatDateTime(property.submittedAt || property.createdAt)}</strong></span>
            <span><small>Last updated</small><strong>{formatDateTime(property.updatedAt)}</strong></span>
            <span><small>Approval</small><AdminBadge tone={statusTone(property.approvalStatus)}>{titleCase(property.approvalStatus)}</AdminBadge></span>
            <span><small>Listing</small><AdminBadge tone={statusTone(property.listingStatus)}>{titleCase(property.listingStatus)}</AdminBadge></span>
          </div>

          <h4>Approval history</h4>
          <div className="admin-review-timeline">
            {history.map((entry) => (
              <div key={entry._id || entry.id}>
                <span className="admin-timeline-dot" />
                <div>
                  <strong>{titleCase(entry.status || entry.action)}</strong>
                  <time>{formatDateTime(entry.createdAt)}</time>
                  {entry.reason && <p>{entry.reason}</p>}
                </div>
              </div>
            ))}
            {!history.length && <p className="admin-muted">No approval history exposed for this property.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminProperties() {
  const { refreshStats } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [meta, setMeta] = useState(null);
  const [requests, setRequests] = useState([]);
  const [categories, setCategories] = useState([]);
  const [mediaById, setMediaById] = useState({});
  const [search, setSearch] = useState('');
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
    approvalStatus: searchParams.get('approvalStatus') || '',
    listingStatus: searchParams.get('listingStatus') || '',
    categoryId: searchParams.get('categoryId') || '',
    sort: searchParams.get('sort') || '-createdAt'
  }), [searchParams]);

  const activeTab = params.approvalStatus
    ? params.approvalStatus
    : params.listingStatus || 'all';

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
      const [propertiesResponse, requestsResponse] = await Promise.all([
        api.get(`/admin/properties${queryString(params)}`),
        api.get('/admin/properties/lifecycle-requests?status=pending&limit=10')
      ]);
      const list = propertiesResponse.data?.properties || [];
      setProperties(list);
      setMeta(propertiesResponse.meta || null);
      setRequests(requestsResponse.data?.requests || requestsResponse.data?.items || []);

      const mediaPairs = await Promise.all(list.map(async (property) => {
        const propertyId = idOf(property);
        const response = await safeGet(`/properties/${propertyId}`);
        return [propertyId, response.data?.media || []];
      }));
      setMediaById(Object.fromEntries(mediaPairs));
    } catch (err) {
      setError(err?.message || 'Unable to load admin properties.');
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    safeGet('/categories?limit=100').then((response) => {
      setCategories(response.data?.categories || []);
    });
  }, []);

  const filteredProperties = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return properties;
    return properties.filter((property) => [
      property.title,
      property.ownerSnapshot?.fullName,
      property.categorySnapshot?.name,
      property.address?.city,
      property.address?.country,
      property.address?.stateProvince
    ].filter(Boolean).join(' ').toLowerCase().includes(term));
  }, [properties, search]);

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
      if (nextDialog.type === 'property') {
        const [adminResponse, publicResponse, ownerResponse] = await Promise.all([
          api.get(`/admin/properties/${nextDialog.id}`),
          safeGet(`/properties/${nextDialog.id}`),
          safeGet(`/admin/users/${idOf(nextDialog.property?.ownerId)}`)
        ]);
        setDetail({ ...adminResponse.data, media: publicResponse.data?.media || [], owner: ownerResponse.data?.user });
      } else {
        const response = await api.get(`/admin/properties/lifecycle-requests/${nextDialog.id}`);
        setDetail(response.data);
      }
    } catch (err) {
      setError(err?.message || 'Unable to load details.');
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

  const afterMutation = async (message) => {
    setNotice(message);
    closeDialog();
    await load();
    await refreshStats();
  };

  const publishProperty = async (property) => {
    const propertyId = idOf(property);
    setBusyId(propertyId);
    setError('');
    setNotice('');
    try {
      await api.post(`/properties/${propertyId}/publish`, {});
      await afterMutation('Property published. It is now visible in public search.');
    } catch (err) {
      setError(err?.message || 'Unable to publish property.');
    } finally {
      setBusyId('');
    }
  };

  const confirmReview = async () => {
    if (!dialog) return;
    const reason = formReason.trim();
    if (dialog.action === 'reject') {
      if (reason.length < 3) {
        setError('A rejection reason of at least 3 characters is required.');
        return;
      }
      if (reason.length > 500) {
        setError('Rejection reason must be 500 characters or fewer.');
        return;
      }
    }

    setBusyId(dialog.id);
    setError('');
    try {
      if (dialog.type === 'property') {
        const body = dialog.action === 'approve' ? { note: formNote.trim() || null } : { reason };
        await api.post(`/admin/properties/${dialog.id}/${dialog.action}`, body);
        await afterMutation(dialog.action === 'approve'
          ? 'Property approved. Publish it to make it visible in public search.'
          : 'Property rejected.');
      } else {
        const body = dialog.action === 'approve' ? { note: formNote.trim() || null } : { reason };
        await api.post(`/admin/properties/lifecycle-requests/${dialog.id}/${dialog.action}`, body);
        await afterMutation('Lifecycle request reviewed.');
      }
    } catch (err) {
      setError(err?.message || 'Unable to complete review.');
    } finally {
      setBusyId('');
    }
  };

  const dialogTitle = dialog?.action === 'approve'
    ? `Approve ${dialog.type === 'property' ? 'property' : 'lifecycle request'}`
    : dialog?.action === 'reject'
      ? `Reject ${dialog.type === 'property' ? 'property' : 'lifecycle request'}`
      : dialog?.type === 'property' ? 'Review property' : 'Review lifecycle request';

  return (
    <section className="admin-properties-page">
      <AdminPageHeader
        eyebrow="Property management"
        title="Properties"
        description="Review submissions, manage listing statuses and resolve lifecycle requests."
      />

      <ErrorBanner error={error} onClose={() => setError('')} />
      <AdminNotice onClose={() => setNotice('')}>{notice}</AdminNotice>

      <AdminPanel
        title="Property queue"
        subtitle="Filters and sorting are applied through the existing admin API."
        actions={<button type="button" className="button small secondary" onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</button>}
      >
        <div className="admin-property-toolbar">
          <AdminTabs
            tabs={TABS}
            value={activeTab}
            onChange={(value) => updateParams({
              approvalStatus: value === 'pending' || value === 'rejected' ? value : '',
              listingStatus: ['published', 'draft', 'archived'].includes(value) ? value : ''
            })}
          />
          <div className="admin-property-filters">
            <input
              className="admin-input"
              type="search"
              placeholder="Search this page"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search properties on this page"
            />
            <select
              className="admin-input"
              value={params.categoryId}
              onChange={(event) => updateParams({ categoryId: event.target.value })}
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id || category._id} value={category.id || category._id}>{category.name}</option>
              ))}
            </select>
            <select
              className="admin-input"
              value={params.sort}
              onChange={(event) => updateParams({ sort: event.target.value })}
              aria-label="Sort properties"
            >
              {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        </div>

        {loading ? <AdminSkeleton rows={5} /> : (
          <>
            <AdminDataTable
              columns={[
                {
                  key: 'title',
                  label: 'Property',
                  className: 'cell-strong',
                  render: (row) => {
                    const cover = coverOf(mediaById[idOf(row)] || []);
                    return (
                      <div className="admin-property-cell">
                        {cover?.secureUrl
                          ? <img src={cover.secureUrl} alt="" loading="lazy" />
                          : <span className="admin-property-thumb-placeholder">—</span>}
                        <Link to={`/properties/${idOf(row)}`}>{row.title}</Link>
                      </div>
                    );
                  }
                },
                { key: 'owner', label: 'Owner', render: (row) => row.ownerSnapshot?.fullName || '—' },
                { key: 'category', label: 'Category', render: (row) => row.categorySnapshot?.name || '—' },
                { key: 'location', label: 'Location', render: (row) => [row.address?.city, row.address?.country].filter(Boolean).join(', ') || '—' },
                { key: 'price', label: 'Price', render: (row) => formatMoney(row.pricing?.rates, row.pricing?.currency) },
                { key: 'submitted', label: 'Submitted', render: (row) => formatDateTime(row.submittedAt || row.updatedAt) },
                {
                  key: 'status',
                  label: 'Status',
                  render: (row) => (
                    <span className="admin-status-stack">
                      <AdminBadge tone={statusTone(row.approvalStatus)}>{titleCase(row.approvalStatus)}</AdminBadge>
                      <AdminBadge tone={statusTone(row.listingStatus)}>{titleCase(row.listingStatus)}</AdminBadge>
                    </span>
                  )
                },
                {
                  key: 'action',
                  label: 'Action',
                  render: (row) => {
                    const propertyId = idOf(row);
                    const canPublish = row.approvalStatus === 'approved' && row.listingStatus === 'draft';
                    return (
                      <div className="admin-row-actions">
                        <button type="button" className="button small" disabled={busyId === propertyId} onClick={() => openDialog({ type: 'property', id: propertyId, property: row })}>Review</button>
                        {canPublish && (
                          <button type="button" className="button small secondary" disabled={busyId === propertyId} onClick={() => publishProperty(row)}>Publish</button>
                        )}
                      </div>
                    );
                  }
                }
              ]}
              rows={filteredProperties}
              empty={search ? 'No properties on this page match your search.' : 'No properties match these filters.'}
            />
            <Pagination meta={meta} page={params.page} onPage={(page) => updateParams({ page })} />
          </>
        )}
      </AdminPanel>

      <AdminPanel title="Lifecycle requests" subtitle="Pending archive and delete requests for existing listings.">
        {requests.length === 0 ? <div className="admin-empty">No pending lifecycle requests.</div> : (
          <div className="admin-request-list">
            {requests.map((request) => {
              const requestId = idOf(request);
              return (
                <div className="admin-request-item" key={requestId}>
                  <div>
                    <strong>{titleCase(request.action)} request</strong>
                    <p>{request.reason || 'No reason provided.'}</p>
                    <small>Property {idOf(request.propertyId)} · {formatDateTime(request.createdAt)}</small>
                  </div>
                  <div className="admin-row-actions">
                    <button type="button" className="button small secondary" onClick={() => openDialog({ type: 'lifecycle', id: requestId, request })}>Review</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AdminPanel>

      <AdminModal
        open={Boolean(dialog)}
        title={dialogTitle}
        description={dialog?.action ? 'Confirm this decision before it is submitted.' : 'All details shown come from the existing property APIs.'}
        size={dialog?.action ? 'md' : 'lg'}
        onClose={closeDialog}
        footer={dialog?.action ? (
          <>
            <button type="button" className="button secondary" onClick={closeDialog} disabled={busyId === dialog.id}>Cancel</button>
            <button
              type="button"
              className={`button ${dialog.action === 'reject' ? 'danger' : ''}`}
              onClick={confirmReview}
              disabled={busyId === dialog.id}
            >
              {busyId === dialog.id ? 'Submitting…' : `Confirm ${dialog.action}`}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="button secondary" onClick={closeDialog}>Close</button>
            {dialog?.type === 'property' && (
              <>
                <button type="button" className="button danger" onClick={() => openDialog({ ...dialog, action: 'reject' })}>Reject</button>
                <button type="button" className="button" onClick={() => openDialog({ ...dialog, action: 'approve' })}>Approve</button>
              </>
            )}
            {dialog?.type === 'lifecycle' && (
              <>
                <button type="button" className="button danger" onClick={() => openDialog({ ...dialog, action: 'reject' })}>Reject</button>
                <button type="button" className="button" onClick={() => openDialog({ ...dialog, action: 'approve' })}>Approve</button>
              </>
            )}
          </>
        )}
      >
        {detailLoading && <AdminSkeleton rows={5} />}
        {!dialog?.action && !detailLoading && dialog?.type === 'property' && <ReviewContent detail={detail} />}
        {!dialog?.action && !detailLoading && dialog?.type === 'lifecycle' && (
          <div className="admin-lifecycle-detail">
            <AdminBadge tone={statusTone(detail?.request?.status)}>{titleCase(detail?.request?.status)}</AdminBadge>
            <h3>{titleCase(detail?.request?.action)} request</h3>
            <p>{detail?.request?.reason || 'No reason provided.'}</p>
            <dl>
              <div><dt>Property</dt><dd>{idOf(detail?.request?.propertyId)}</dd></div>
              <div><dt>Requested by</dt><dd>{idOf(detail?.request?.requestedBy)}</dd></div>
              <div><dt>Created</dt><dd>{formatDateTime(detail?.request?.createdAt)}</dd></div>
            </dl>
          </div>
        )}
        {dialog?.action && (
          <div className="admin-confirm-body">
            {dialog.action === 'approve' ? (
              <>
                <label htmlFor="admin-review-note">Note (optional)</label>
                <textarea id="admin-review-note" className="admin-input" rows="4" maxLength="1000" value={formNote} onChange={(event) => setFormNote(event.target.value)} placeholder="Add an optional note for the audit trail" />
              </>
            ) : (
              <>
                <label htmlFor="admin-review-reason">Rejection reason <span aria-hidden="true">*</span></label>
                <textarea id="admin-review-reason" className="admin-input" rows="4" minLength="3" maxLength="500" value={formReason} onChange={(event) => setFormReason(event.target.value)} placeholder="Explain why this submission was rejected" />
                <small>Required. 3–500 characters.</small>
              </>
            )}
          </div>
        )}
      </AdminModal>
    </section>
  );
}
