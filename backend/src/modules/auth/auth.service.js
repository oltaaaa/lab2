import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { cached, invalidate } from '../../lib/cache.js';
import { unauthorized } from '../../lib/errors.js';
import { authRepo } from './auth.repo.js';
import { usersRepo } from '../users/users.repo.js';
import * as audit from '../audit/audit.service.js';

const sha256 = (v) => createHash('sha256').update(v).digest('hex');
export const hashPassword = (password) => bcrypt.hash(password, 12);
export const checkPassword = (password, hash) => bcrypt.compare(password, hash);
// Compared when the email does not exist, so response time does not reveal which emails are registered
const DUMMY_HASH = bcrypt.hashSync(randomBytes(16).toString('hex'), 12);

/** Current user + roles + permissions; cached in Redis because every request needs it. */
export const getAuthContext = (userId) => cached(`auth:${userId}`, 'context', 60, () => authRepo.findContext(userId));
export const clearAuthContext = (userId) => invalidate(`auth:${userId}`);

async function issueSession(userId) {
  const user = await getAuthContext(userId);
  if (!user?.is_active) throw unauthorized('This account has been disabled');
  const refreshToken = randomBytes(48).toString('base64url');
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_DAYS * 86400000);
  await authRepo.insertToken(userId, sha256(refreshToken), expiresAt);
  const accessToken = jwt.sign({}, env.JWT_ACCESS_SECRET, { subject: String(userId), expiresIn: `${env.ACCESS_TOKEN_MINUTES}m`, algorithm: 'HS256' });
  return { accessToken, refreshToken, expiresAt, user };
}

export async function register(data, actor) {
  const user = await usersRepo.create({ ...data, password_hash: await hashPassword(data.password) }, ['User'], null);
  await audit.record({ actor: { ...actor, id: user.id }, action: 'register', entity: 'user', entityId: user.id });
  return issueSession(user.id);
}

export async function login({ email, password }, actor) {
  const found = await authRepo.findCredentials(email);
  const ok = await checkPassword(password, found?.password_hash ?? DUMMY_HASH);
  if (!found || !ok) {
    await audit.record({ actor, action: 'login_failed', entity: 'user', entityId: found?.id });
    throw unauthorized('Wrong email or password');
  }
  if (!found.is_active) throw unauthorized('This account has been disabled');
  await audit.record({ actor: { ...actor, id: found.id }, action: 'login', entity: 'user', entityId: found.id });
  await authRepo.deleteExpired();
  return issueSession(found.id);
}

/** Refresh token rotation: each token works once. */
export async function refresh(token) {
  if (!token) throw unauthorized('No active session');
  const hash = sha256(token);
  const active = await authRepo.revokeActive(hash);
  if (active) return issueSession(active.user_id);

  const revoked = await authRepo.findRevoked(hash);
  // Two browser tabs may refresh at the same moment; that is not an attack
  if (revoked?.just_rotated) return issueSession(revoked.user_id);
  // An old token used again means it was probably stolen: end every session
  if (revoked) await authRepo.deleteAllForUser(revoked.user_id);
  throw unauthorized('Session expired');
}

export const logout = async (token) => {
  if (token) await authRepo.deleteToken(sha256(token));
};
export const endAllSessions = (userId) => authRepo.deleteAllForUser(userId);
