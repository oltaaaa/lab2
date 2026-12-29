import { env } from '../../config/env.js';
import { actorOf } from '../../lib/actor.js';
import * as authService from './auth.service.js';

const COOKIE = 'refresh_token';
// httpOnly: JavaScript cannot read it. sameSite strict: other websites cannot send it.
const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: env.COOKIE_SECURE, path: '/api/auth' };

function sendSession(res, session, status = 200) {
  res.cookie(COOKIE, session.refreshToken, { ...cookieOptions, expires: session.expiresAt });
  res.status(status).json({ data: { accessToken: session.accessToken, user: session.user } });
}

export const register = async (req, res) => sendSession(res, await authService.register(req.body, actorOf(req)), 201);
export const login = async (req, res) => sendSession(res, await authService.login(req.body, actorOf(req)));
export const refresh = async (req, res) => sendSession(res, await authService.refresh(req.cookies[COOKIE]));
export const logout = async (req, res) => {
  await authService.logout(req.cookies[COOKIE]);
  res.clearCookie(COOKIE, cookieOptions).status(204).end();
};
