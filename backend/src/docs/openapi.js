import { z } from 'zod';
import * as auth from '../modules/auth/auth.schema.js';
import * as bookings from '../modules/bookings/bookings.schema.js';
import * as brands from '../modules/brands/brands.schema.js';
import * as cars from '../modules/cars/cars.schema.js';
import * as categories from '../modules/categories/categories.schema.js';
import * as extras from '../modules/extras/extras.schema.js';
import * as features from '../modules/features/features.schema.js';
import * as insurance from '../modules/insurance/insurance.schema.js';
import * as locations from '../modules/locations/locations.schema.js';
import * as maintenance from '../modules/maintenance/maintenance.schema.js';
import * as messages from '../modules/messages/messages.schema.js';
import * as models from '../modules/models/models.schema.js';
import * as payments from '../modules/payments/payments.schema.js';
import * as promotions from '../modules/promotions/promotions.schema.js';
import * as reports from '../modules/reports/reports.schema.js';
import * as reviews from '../modules/reviews/reviews.schema.js';
import * as roles from '../modules/roles/roles.schema.js';
import * as settings from '../modules/settings/settings.schema.js';
import * as users from '../modules/users/users.schema.js';

const LIST = ['q', 'page', 'limit', 'sort', 'order'];
const crud = (name, s, readAccess, access) => [
  ['get', `/${name}`, 'List with search and filters', readAccess, null, LIST],
  ['get', `/${name}/{id}`, 'Get one', readAccess],
  ['post', `/${name}`, 'Create', access, s.createSchema],
  ['patch', `/${name}/{id}`, 'Update', access, s.updateSchema],
  ['delete', `/${name}/{id}`, 'Delete', access],
];

// [method, path, summary, access: null = public | 'user' = signed in | permission, body schema, query params]
export const endpoints = [
  ['post', '/auth/register', 'Create a customer account', null, auth.registerSchema],
  ['post', '/auth/login', 'Sign in; sets the refresh token cookie', null, auth.loginSchema],
  ['post', '/auth/refresh', 'Exchange the refresh cookie for a new access token', null],
  ['post', '/auth/logout', 'End the session', null],

  ['get', '/users/me', 'My profile, roles and permissions', 'user'],
  ['patch', '/users/me', 'Update my profile', 'user', users.updateMeSchema],
  ['put', '/users/me/password', 'Change my password and end all sessions', 'user', users.changePasswordSchema],
  ['put', '/users/me/avatar', 'Upload my avatar', 'user', 'file'],
  ['get', '/users', 'Search users', 'users.manage', null, [...LIST, 'role', 'isActive', 'from', 'to']],
  ['get', '/users/{id}', 'Get a user', 'users.manage'],
  ['post', '/users', 'Create a user', 'users.manage', users.createUserSchema],
  ['patch', '/users/{id}', 'Update a user or their roles', 'users.manage', users.updateUserSchema],
  ['delete', '/users/{id}', 'Deactivate a user', 'users.manage'],

  ['get', '/roles', 'List roles', 'roles.manage'],
  ['get', '/roles/permissions', 'List permissions', 'roles.manage'],
  ['post', '/roles', 'Create a role', 'roles.manage', roles.createRoleSchema],
  ['patch', '/roles/{id}', 'Update a role', 'roles.manage', roles.updateRoleSchema],
  ['delete', '/roles/{id}', 'Delete a role', 'roles.manage'],

  ['get', '/cars', 'Search cars; from + to shows only cars free on those dates', null, null,
    [...LIST, 'brandId', 'categoryId', 'locationId', 'transmission', 'fuelType', 'status', 'minPrice', 'maxPrice', 'minSeats', 'minYear', 'featured', 'featureId', 'from', 'to', 'all']],
  ['get', '/cars/{id}', 'Car details', null],
  ['get', '/cars/{id}/availability', 'Dates already booked', null],
  ['post', '/cars', 'Add a car', 'cars.manage', cars.createCarSchema],
  ['patch', '/cars/{id}', 'Update a car', 'cars.manage', cars.updateCarSchema],
  ['delete', '/cars/{id}', 'Retire a car', 'cars.manage'],
  ['post', '/files/cars/{carId}', 'Add a car photo', 'cars.manage', 'file'],
  ['delete', '/files/{id}', 'Delete a car photo', 'cars.manage'],

  ...crud('brands', brands, null, 'cars.manage'),
  ...crud('categories', categories, null, 'cars.manage'),
  ...crud('models', models, null, 'cars.manage'),
  ...crud('locations', locations, null, 'cars.manage'),
  ...crud('features', features, null, 'cars.manage'),
  ...crud('extras', extras, null, 'cars.manage'),
  ...crud('insurance', insurance, null, 'cars.manage'),
  ...crud('promotions', promotions, 'bookings.manage', 'bookings.manage'),
  ['get', '/promotions/check/{code}', 'Check a promo code', 'user'],

  ['get', '/bookings', 'Search all bookings', 'bookings.manage', null, [...LIST, 'status', 'carId', 'locationId', 'from', 'to', 'minTotal', 'maxTotal', 'unpaid']],
  ['get', '/bookings/mine', 'My bookings', 'user', null, [...LIST, 'status']],
  ['get', '/bookings/{id}', 'Booking details (owner or staff)', 'user'],
  ['post', '/bookings', 'Book a car', 'user', bookings.createBookingSchema],
  ['patch', '/bookings/{id}/status', 'Change booking status', 'bookings.manage', bookings.changeStatusSchema],
  ['post', '/bookings/{id}/cancel', 'Cancel my booking', 'user', bookings.cancelSchema],

  ['get', '/payments', 'Search payments', 'payments.manage', null, [...LIST, 'method', 'status', 'from', 'to', 'minAmount', 'maxAmount']],
  ['post', '/payments', 'Record a payment', 'payments.manage', payments.createPaymentSchema],
  ['post', '/payments/{id}/refund', 'Mark a payment as refunded', 'payments.manage'],

  ['get', '/reviews/latest', 'Latest approved reviews', null],
  ['get', '/reviews/car/{carId}', 'Approved reviews of a car', null],
  ['post', '/reviews', 'Review a completed booking', 'user', reviews.createReviewSchema],
  ['get', '/reviews', 'Search all reviews', 'reviews.moderate', null, [...LIST, 'rating', 'minRating', 'isApproved']],
  ['patch', '/reviews/{id}', 'Approve or hide a review', 'reviews.moderate', reviews.moderateSchema],
  ['delete', '/reviews/{id}', 'Delete a review', 'reviews.moderate'],

  ['get', '/maintenance', 'Search maintenance records', 'maintenance.manage', null, [...LIST, 'status', 'carId', 'from', 'to', 'minCost', 'maxCost']],
  ['post', '/maintenance', 'Add a maintenance record', 'maintenance.manage', maintenance.createSchema],
  ['patch', '/maintenance/{id}', 'Update a maintenance record', 'maintenance.manage', maintenance.updateSchema],
  ['delete', '/maintenance/{id}', 'Delete a maintenance record', 'maintenance.manage'],

  ['get', '/favorites', 'My favorite cars', 'user'],
  ['put', '/favorites/{carId}', 'Add a favorite', 'user'],
  ['delete', '/favorites/{carId}', 'Remove a favorite', 'user'],

  ['get', '/notifications', 'My notifications', 'user', null, [...LIST, 'isRead', 'type']],
  ['patch', '/notifications/read-all', 'Mark all as read', 'user'],
  ['patch', '/notifications/{id}/read', 'Mark one as read', 'user'],

  ['get', '/messages/mine', 'My support chat', 'user'],
  ['post', '/messages/mine', 'Write to support', 'user', messages.sendSchema],
  ['get', '/messages/threads', 'All support chats', 'chat.support'],
  ['get', '/messages/threads/{customerId}', 'Open one chat', 'chat.support'],
  ['post', '/messages/threads/{customerId}', 'Reply to a customer', 'chat.support', messages.sendSchema],

  ['get', '/cms', 'All website content', null],
  ['put', '/cms/{key}', 'Update a content block', 'cms.manage', z.record(z.string(), z.any())],
  ['get', '/settings/public', 'Settings needed by the website', null],
  ['get', '/settings', 'All settings', 'settings.manage'],
  ['put', '/settings/{key}', 'Update a setting', 'settings.manage', settings.updateSettingSchema],

  ['get', '/admin/dashboard', 'Dashboard numbers', 'dashboard.view'],
  ['get', '/audit', 'Search the audit log', 'audit.view', null, [...LIST, 'action', 'entity', 'userId', 'from', 'to']],
  ['get', '/reports/options', 'What a report can contain', 'reports.view'],
  ['post', '/reports/run', 'Run a custom report', 'reports.view', reports.reportSchema],
  ['post', '/reports/export/{format}', 'Export a report (csv, xlsx, json)', 'reports.view', reports.reportSchema],
  ['get', '/data-transfer', 'Lists that can be exported or imported', 'data.transfer'],
  ['get', '/data-transfer/{dataset}/export/{format}', 'Export a list (csv, xlsx, json)', 'data.transfer'],
  ['post', '/data-transfer/{dataset}/import', 'Import a list', 'data.transfer', 'file'],
];

const body = (schema) =>
  schema === 'file'
    ? { required: true, content: { 'multipart/form-data': { schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } } } }
    : { required: true, content: { 'application/json': { schema: z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any', target: 'openapi-3.0' }) } } };

const paths = {};
for (const [method, path, summary, access, schema, query] of endpoints) {
  (paths[path] ??= {})[method] = {
    tags: [path.split('/')[1]],
    summary,
    description: access === null ? 'Public' : access === 'user' ? 'Any signed-in user' : `Permission: ${access}`,
    ...(access && { security: [{ bearerAuth: [] }] }),
    parameters: [
      ...[...path.matchAll(/\{(\w+)\}/g)].map(([, name]) => ({ name, in: 'path', required: true, schema: { type: /id$/i.test(name) ? 'integer' : 'string' } })),
      ...(query ?? []).map((name) => ({ name, in: 'query', schema: { type: 'string' } })),
    ],
    ...(schema && { requestBody: body(schema) }),
    responses: {
      [method === 'delete' ? 204 : 200]: { description: 'Success' }, 400: { description: 'Invalid data' },
      ...(access && { 401: { description: 'Not signed in' } }), ...(access && access !== 'user' && { 403: { description: 'No permission' } }),
    },
  };
}

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'DriveEasy Car Rental API', version: '1.0.0', description: 'Sign in with POST /auth/login, then press Authorize and paste the accessToken.' },
  servers: [{ url: '/api' }],
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths,
};
