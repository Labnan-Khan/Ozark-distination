export function idOf(value) {
  return typeof value === 'string' ? value : value?._id || value?.id || '';
}

export function titleCase(value) {
  const text = String(value || '').replace(/_/g, ' ');
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '—';
}

export function statusTone(value) {
  const status = String(value || '').toLowerCase();
  if (['approved', 'published', 'active', 'confirmed', 'completed', 'available'].includes(status)) return 'green';
  if (['pending', 'cancellation_requested', 'pending_deletion'].includes(status)) return 'amber';
  if (['rejected', 'cancelled', 'suspended', 'deactivated', 'deleted', 'expired'].includes(status)) return 'red';
  if (['draft', 'archived', 'withdrawn'].includes(status)) return 'purple';
  if (['owner', 'admin'].includes(status)) return 'blue';
  return 'neutral';
}

export function addressLine(address) {
  if (!address) return '—';
  return [address.area, address.city, address.stateProvince, address.country].filter(Boolean).join(', ') || '—';
}

export function formatMoney(rates, currency) {
  const rate = Array.isArray(rates)
    ? rates.find((item) => item?.amountMinor !== undefined && item?.amountMinor !== null)
    : rates;
  const amountMinor = Number(rate?.amountMinor);
  if (!Number.isFinite(amountMinor)) return '—';
  const code = String(currency || rate?.currency || 'USD').toUpperCase();
  const amount = amountMinor / 100;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: code, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${code}`;
  }
}

export function mediaUrl(media) {
  if (!media) return '';
  if (Array.isArray(media)) return mediaUrl(media.find((item) => item?.isCover) || media[0]);
  return media.secureUrl || media.url || '';
}

export function displayValue(value, fallback = '—') {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') {
    if (Array.isArray(value)) return value.length ? value.map((item) => displayValue(item, '')).filter(Boolean).join(', ') : fallback;
    if (value.fullName) return value.fullName;
    if (value.name) return value.name;
    if (value.label) return value.label;
    return JSON.stringify(value);
  }
  return String(value);
}

export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '—';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
}

export function currentDateISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function daysAgoISO(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}
