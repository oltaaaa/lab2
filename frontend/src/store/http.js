import { signedIn, signedOut } from './authSlice.js';

let store;
export const bindStore = (s) => { store = s; };

const FLAG = 'has_session'; // avoids a pointless refresh request for visitors who never signed in
let refreshing = null;

/** Gets a new access token with the refresh cookie. Parallel callers share one request. */
export function refreshSession() {
  refreshing ??= (async () => {
    try {
      const res = await fetch('/api/auth/refresh', { method: 'POST' });
      if (res.ok) {
        startSession((await res.json()).data);
        return true;
      }
      // Only a clear "no" ends the session; a server restart (502) must not sign people out
      if (res.status === 401) endSession();
      else if (store.getState().auth.status === 'loading') store.dispatch(signedOut());
    } catch {
      if (store.getState().auth.status === 'loading') store.dispatch(signedOut());
    }
    return false;
  })().finally(() => { refreshing = null; });
  return refreshing;
}

export function startSession(session) {
  localStorage.setItem(FLAG, '1');
  store.dispatch(signedIn(session));
}
export function endSession() {
  localStorage.removeItem(FLAG);
  store.dispatch(signedOut());
}
export const restoreSession = () => (localStorage.getItem(FLAG) ? refreshSession() : store.dispatch(signedOut()));

/** fetch + access token; when the token has expired it refreshes once and repeats the request. */
export async function authFetch(path, init = {}) {
  const send = () => {
    const token = store.getState().auth.token;
    return fetch(`/api${path}`, { ...init, headers: { ...init.headers, ...(token && { Authorization: `Bearer ${token}` }) } });
  };
  const res = await send();
  if (res.status === 401 && store.getState().auth.token && !path.startsWith('/auth/') && (await refreshSession())) return send();
  return res;
}

export async function readError(res) {
  const body = await res.json().catch(() => null);
  return { status: res.status, message: body?.error?.message ?? 'The server did not answer. Try again in a moment.', details: body?.error?.details };
}

/** Downloads a protected file (exports, reports). */
export async function download(path, body) {
  const res = await authFetch(path, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw await readError(res);
  const name = /filename="(.+?)"/.exec(res.headers.get('Content-Disposition'))?.[1] ?? 'download';
  const url = URL.createObjectURL(await res.blob());
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
