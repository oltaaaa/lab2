import { Star, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { label } from '../lib/format.js';
import { dismissToast } from '../store/uiSlice.js';

const TONES = {
  green: 'bg-emerald-50 text-emerald-800', amber: 'bg-amber-50 text-amber-800', blue: 'bg-sky-50 text-sky-800',
  gray: 'bg-slate-100 text-slate-700', red: 'bg-red-50 text-red-800',
};
const STATUS = {
  pending: 'amber', confirmed: 'blue', active: 'green', completed: 'gray', cancelled: 'red', available: 'green', maintenance: 'amber',
  retired: 'gray', scheduled: 'blue', in_progress: 'amber', refunded: 'red', approved: 'green', hidden: 'gray', disabled: 'red',
};
export const Badge = ({ status, tone, children }) => (
  <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TONES[tone ?? STATUS[status] ?? 'gray']}`}>{children ?? label(status)}</span>
);

export const Spinner = () => (
  <div className="flex justify-center p-12" role="status">
    <span className="size-7 rounded-full border-3 border-line border-t-primary animate-spin" /><span className="sr-only">Loading</span>
  </div>
);
export const Empty = ({ title, children }) => (
  <div className="text-center py-14 px-4"><p className="font-semibold">{title}</p><div className="text-muted text-sm mt-1">{children}</div></div>
);
export const ErrorBox = ({ error, retry }) => (
  <Empty title="This could not be loaded">{error?.message}{retry && <button className="btn-plain mt-4 mx-auto flex" onClick={retry}>Try again</button>}</Empty>
);
/** Handles loading / error for a query, then renders children with the data. */
export const Loaded = ({ query, children }) =>
  query.data ? children(query.data) : query.isError ? <ErrorBox error={query.error} retry={query.refetch} /> : <Spinner />;

export const Field = ({ label: text, hint, children, className = '' }) => (
  <label className={`block ${className}`}>
    <span className="block text-sm font-semibold mb-1">{text}</span>{children}{hint && <span className="block text-xs text-muted mt-1">{hint}</span>}
  </label>
);
export const Select = ({ options, placeholder, ...props }) => (
  <select className="input" {...props}>
    {placeholder !== undefined && <option value="">{placeholder}</option>}
    {options.map((o) => (typeof o === 'object' ? <option key={o.value} value={o.value}>{o.label}</option> : <option key={o} value={o}>{label(o)}</option>))}
  </select>
);

export function Dialog({ title, onClose, wide, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose(); }} aria-label={title}
      className={`rounded-box bg-white w-[calc(100%-2rem)] ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-[90dvh] p-0`}>
      <div className="flex items-center justify-between px-5 h-14 border-b border-line sticky top-0 bg-white z-10">
        <h2 className="font-bold">{title}</h2>
        <button type="button" className="btn-icon" onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}
export function Confirm({ title, text, action, busy, onConfirm, onClose }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="text-sm text-muted">{text}</p>
      <div className="flex justify-end gap-2 mt-6">
        <button className="btn-plain" onClick={onClose}>Go back</button>
        <button className="btn-danger" disabled={busy} onClick={onConfirm}>{action}</button>
      </div>
    </Dialog>
  );
}

export const Stars = ({ value, size = 15 }) => (
  <span className="inline-flex text-amber-500" role="img" aria-label={`${value} out of 5`}>
    {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} fill={n <= Math.round(value) ? 'currentColor' : 'none'} />)}
  </span>
);

export function Pagination({ meta, onPage }) {
  if (!meta || meta.pages <= 1) return null;
  return (
    <nav className="flex items-center justify-between gap-3 text-sm" aria-label="Pages">
      <button className="btn-plain" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>Previous</button>
      <span className="text-muted">Page {meta.page} of {meta.pages}</span>
      <button className="btn-plain" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>Next</button>
    </nav>
  );
}

function Toast({ item }) {
  const dispatch = useDispatch();
  useEffect(() => {
    const t = setTimeout(() => dispatch(dismissToast(item.id)), item.kind === 'error' ? 9000 : 5000);
    return () => clearTimeout(t);
  }, [dispatch, item]);
  const edge = { success: 'border-l-emerald-600', error: 'border-l-red-600', info: 'border-l-sky-600' }[item.kind];
  return (
    <div className={`card border-l-4 ${edge} shadow-lg p-3 flex gap-2 text-sm`}>
      <div className="flex-1 min-w-0 break-words">{item.title && <p className="font-semibold">{item.title}</p>}{item.text}</div>
      <button onClick={() => dispatch(dismissToast(item.id))} aria-label="Dismiss"><X size={16} /></button>
    </div>
  );
}
export function Toasts() {
  const toasts = useSelector((s) => s.ui.toasts);
  return <div aria-live="polite" className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-88 space-y-2 z-50">{toasts.map((t) => <Toast key={t.id} item={t} />)}</div>;
}
