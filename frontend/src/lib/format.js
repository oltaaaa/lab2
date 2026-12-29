export const date = (v) => (v ? new Date(v.length === 10 ? `${v}T00:00` : v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const dateTime = (v) => (v ? new Date(v).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
export const label = (v) => String(v ?? '').replace(/[_.-]/g, ' ').replace(/^./, (c) => c.toUpperCase());
/** YYYY-MM-DD in local time, moved by some days */
export const isoDay = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('en-CA');
};
export const daysBetween = (a, b) => Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 86400000));
