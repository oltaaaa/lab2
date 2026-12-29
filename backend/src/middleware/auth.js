import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { unauthorized, forbidden } from '../lib/errors.js';
import { getAuthContext } from '../modules/auth/auth.service.js';

/** Verifies an access token and returns the current user with roles and permissions. */
export async function userFromToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw unauthorized('Invalid or expired token');
  }
  const user = await getAuthContext(Number(payload.sub));
  if (!user?.is_active) throw unauthorized('Account is not active');
  return user;
}

const bearer = (req) => (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null);

export async function requireAuth(req, res, next) {
  const token = bearer(req);
  if (!token) throw unauthorized();
  req.user = await userFromToken(token);
  next();
}

/** Public endpoints that show more to staff. */
export async function optionalAuth(req, res, next) {
  const token = bearer(req);
  if (token) req.user = await userFromToken(token);
  next();
}

/** Role based access: roles own permissions, endpoints ask for a permission. */
export const requirePermission = (...names) => [
  requireAuth,
  (req, res, next) => {
    if (!names.every((n) => req.user.permissions.includes(n))) throw forbidden();
    next();
  },
];
