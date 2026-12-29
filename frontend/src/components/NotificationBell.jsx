import { Bell } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { dateTime } from '../lib/format.js';
import { useAction } from '../lib/hooks.js';
import { useGetQuery } from '../store/api.js';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const { data } = useGetQuery({ path: 'notifications', params: { limit: 15 } });
  const [run] = useAction();
  const unread = data?.meta.unread ?? 0;

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !box.current?.contains(e.target))) setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
  }, [open]);

  return (
    <div className="relative" ref={box}>
      <button className="btn-icon relative" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Notifications, ${unread} unread`}>
        <Bell size={19} />
        {unread > 0 && <span className="absolute top-0 right-0 min-w-4.5 h-4.5 px-1 rounded-full bg-red-600 text-white text-[11px] font-bold leading-4.5">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <div className="card shadow-xl fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-88 z-40">
          <div className="flex items-center justify-between px-4 h-12 border-b border-line">
            <p className="font-bold">Notifications</p>
            {unread > 0 && <button className="text-sm font-semibold text-primary" onClick={() => run({ path: 'notifications/read-all', method: 'PATCH' })}>Mark all read</button>}
          </div>
          <ul className="max-h-96 overflow-y-auto divide-y divide-line">
            {data?.data.length === 0 && <li className="p-6 text-center text-sm text-muted">You have no notifications.</li>}
            {data?.data.map((n) => (
              <li key={n.id}>
                <button className={`w-full text-left px-4 py-3 text-sm hover:bg-canvas ${n.is_read ? 'text-muted' : ''}`} onClick={() => !n.is_read && run({ path: `notifications/${n.id}/read`, method: 'PATCH' })}>
                  <span className={n.is_read ? '' : 'font-bold'}>{n.title}</span>
                  <span className="block">{n.message}</span><span className="block text-xs text-muted mt-1">{dateTime(n.created_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
