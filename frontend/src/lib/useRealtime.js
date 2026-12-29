import { useEffect } from 'react';
import { useSelector, useStore } from 'react-redux';
import { io } from 'socket.io-client';
import { api, tagsFor } from '../store/api.js';
import { refreshSession } from '../store/http.js';
import { liveChanged, toast, typing } from '../store/uiSlice.js';

let socket;
export const sendTyping = (customerId) => socket?.emit('chat:typing', { customerId });

/** One WebSocket for the whole app. Each event refreshes only the data it concerns. */
export function useRealtime() {
  const store = useStore();
  const status = useSelector((s) => s.auth.status);
  const userId = useSelector((s) => s.auth.user?.id);

  useEffect(() => {
    if (status === 'loading') return undefined;
    const { dispatch, getState } = store;
    const refresh = (...tags) => dispatch(api.util.invalidateTags(tags));
    let retry;
    // auth is a function so that a reconnect always sends the newest token
    const s = io({ auth: (cb) => cb({ token: getState().auth.token }) });
    socket = s;

    let wasConnected = false;
    s.on('connect', () => {
      dispatch(liveChanged(true));
      if (wasConnected) refresh('notifications', 'bookings', 'messages', 'cms', 'settings'); // catch up on what was missed offline
      wasConnected = true;
    });
    s.on('disconnect', async (reason) => {
      dispatch(liveChanged(false));
      // The server closes the connection when roles change or the account is disabled
      if (reason === 'io server disconnect' && (await refreshSession())) s.connect();
    });
    s.on('connect_error', (err) => {
      if (err.message !== 'unauthorized') return; // network errors reconnect on their own
      retry = setTimeout(async () => (await refreshSession()) && s.connect(), 1000);
    });

    s.on('notification:new', (n) => {
      dispatch(toast(n.message, 'info', n.title));
      refresh('notifications');
    });
    s.on('booking:changed', () => refresh(...tagsFor('bookings'), 'payments'));
    s.on('chat:message', (m) => {
      if (m.sender_id !== getState().auth.user?.id && !/chat|support/.test(window.location.pathname)) dispatch(toast(m.body.slice(0, 120), 'info', `Message from ${m.sender_name}`));
      refresh('messages');
    });
    s.on('chat:typing', (t) => dispatch(typing({ ...t, at: Date.now() })));
    s.on('cms:updated', () => refresh('cms'));
    s.on('settings:updated', () => refresh('settings'));

    return () => {
      clearTimeout(retry);
      s.disconnect();
    };
  }, [status, userId, store]);
}
