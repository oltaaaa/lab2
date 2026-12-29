import { createApi } from '@reduxjs/toolkit/query/react';
import { authFetch, readError } from './http.js';

async function baseQuery({ path, method = 'GET', params, body }) {
  const query = new URLSearchParams(Object.entries(params ?? {}).filter(([, v]) => v !== '' && v !== null && v !== undefined)).toString();
  const isForm = body instanceof FormData;
  try {
    const res = await authFetch(`/${path}${query ? `?${query}` : ''}`, {
      method,
      ...(body && { body: isForm ? body : JSON.stringify(body) }),
      ...(body && !isForm && { headers: { 'Content-Type': 'application/json' } }),
    });
    if (!res.ok) return { error: await readError(res) };
    return { data: res.status === 204 ? null : await res.json() };
  } catch {
    return { error: { status: 0, message: 'No connection to the server' } };
  }
}

const RESOURCES = [
  'admin', 'audit', 'bookings', 'brands', 'cars', 'categories', 'cms', 'data-transfer', 'extras', 'favorites', 'features', 'insurance',
  'locations', 'maintenance', 'messages', 'models', 'notifications', 'payments', 'promotions', 'reports', 'reviews', 'roles', 'settings', 'users',
];
// Changing one resource also makes these stale
const ALSO = {
  bookings: ['cars', 'admin', 'audit'], payments: ['bookings', 'admin', 'audit'], cars: ['favorites', 'admin', 'audit'], files: ['cars', 'favorites'],
  reviews: ['bookings', 'cars'], maintenance: ['cars', 'admin'], 'data-transfer': RESOURCES, brands: ['models', 'cars'], categories: ['models', 'cars'],
  models: ['cars'], locations: ['cars'], features: ['cars'], roles: ['users'], users: ['roles'],
};
export const tagsFor = (path) => {
  const root = path.split('/')[0];
  return [root, ...(ALSO[root] ?? [])].filter((t) => RESOURCES.includes(t));
};

/**
 * Two generic endpoints cover the whole REST API:
 *   useGetQuery({ path: 'cars', params })          reads and caches
 *   useSendMutation()({ path, method, body })      writes, then refreshes what is on screen
 */
export const api = createApi({
  baseQuery,
  tagTypes: RESOURCES,
  endpoints: (build) => ({
    get: build.query({ query: (args) => args, providesTags: (r, e, { path }) => [path.split('/')[0]].filter((t) => RESOURCES.includes(t)) }),
    send: build.mutation({ query: (args) => ({ method: 'POST', ...args }), invalidatesTags: (r, error, { path }) => (error ? [] : tagsFor(path)) }),
  }),
});
export const { useGetQuery, useSendMutation } = api;
