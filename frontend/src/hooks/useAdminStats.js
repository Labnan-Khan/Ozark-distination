import { useCallback, useEffect, useState } from 'react';
import { api, queryString } from '../api/client.js';

const EMPTY_STATS = {
  properties: { total: 0, approved: 0, pending: 0, rejected: 0, published: 0, draft: 0, archived: 0 },
  users: { total: 0, active: 0, owners: 0, customers: 0 },
  bookings: { total: 0, pending: 0, confirmed: 0, completed: 0, cancelled: 0 },
  categories: [],
  recentProperties: [],
  recentUsers: [],
  recentBookings: [],
  activity: []
};

function countWhere(items, predicate) {
  return items.filter(predicate).length;
}

function hasRole(user, role) {
  return (user?.roles || []).includes(role);
}

async function safeGet(path) {
  try {
    return await api.get(path);
  } catch {
    return {};
  }
}

function countOf(response) {
  const total = Number(response?.meta?.total ?? response?.data?.meta?.total);
  return Number.isFinite(total) ? total : 0;
}

function listOf(response, key) {
  const data = response?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

export function useAdminStats() {
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [propertyResponse, approvedResponse, pendingResponse, rejectedResponse, userResponse, bookingResponse, categoryResponse, activityResponse] = await Promise.all([
        safeGet('/admin/properties?limit=100&sort=-createdAt'),
        safeGet(`/admin/properties${queryString({ approvalStatus: 'approved', limit: 1 })}`),
        safeGet(`/admin/properties${queryString({ approvalStatus: 'pending', limit: 1 })}`),
        safeGet(`/admin/properties${queryString({ approvalStatus: 'rejected', limit: 1 })}`),
        safeGet('/admin/users?limit=100&sort=-createdAt'),
        safeGet('/admin/bookings?limit=100&sort=-createdAt'),
        safeGet('/categories?limit=100'),
        safeGet('/admin/audit-logs?limit=6&sort=-createdAt')
      ]);

      const properties = listOf(propertyResponse, 'properties');
      const users = listOf(userResponse, 'users');
      const bookings = listOf(bookingResponse, 'bookings');
      const categories = listOf(categoryResponse, 'categories').filter((category) => category.isActive !== false);

      setStats({
        properties: {
          total: countOf(propertyResponse),
          approved: countOf(approvedResponse),
          pending: countOf(pendingResponse),
          rejected: countOf(rejectedResponse),
          published: countWhere(properties, (item) => item.listingStatus === 'published'),
          draft: countWhere(properties, (item) => item.listingStatus === 'draft'),
          archived: countWhere(properties, (item) => item.listingStatus === 'archived')
        },
        users: {
          total: countOf(userResponse),
          active: countWhere(users, (item) => item.accountStatus === 'active'),
          owners: countWhere(users, (item) => hasRole(item, 'owner')),
          customers: countWhere(users, (item) => hasRole(item, 'customer'))
        },
        bookings: {
          total: countOf(bookingResponse),
          pending: countWhere(bookings, (item) => item.status === 'pending'),
          confirmed: countWhere(bookings, (item) => item.status === 'confirmed'),
          completed: countWhere(bookings, (item) => item.status === 'completed'),
          cancelled: countWhere(bookings, (item) => item.status === 'cancelled')
        },
        categories: categories.map((category) => ({
          id: category.id || category._id,
          code: category.code,
          name: category.name,
          count: countWhere(properties, (item) => item.categoryId === (category.id || category._id))
        })),
        recentProperties: properties.slice(0, 5),
        recentUsers: users.slice(0, 5),
        recentBookings: bookings.slice(0, 5),
        activity: listOf(activityResponse, 'logs')
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { stats, loading, refresh };
}
