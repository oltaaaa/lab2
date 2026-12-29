import { useState } from 'react';

/**
 * Single-series column chart: one color, thin columns, light grid, tooltip on hover and focus.
 * data = [{ label, value }]. The same numbers are available to screen readers as a table.
 */
export default function BarChart({ data, format = String, title }) {
  const [active, setActive] = useState(null);
  const max = Math.max(...data.map((d) => d.value), 0);
  const step = 10 ** Math.floor(Math.log10(max || 1));
  const top = max === 0 ? 1 : [1, 2, 2.5, 5, 10].map((m) => m * step).find((v) => v >= max);
  return (
    <figure>
      <div className="grid grid-cols-[auto_1fr] gap-x-3" aria-hidden="true">
        <div className="flex flex-col justify-between text-xs text-muted text-right h-52 -my-2 tabular-nums">{[1, 0.5, 0].map((f) => <span key={f}>{format(top * f)}</span>)}</div>
        <div className="relative h-52 flex">
          {[0, 50, 100].map((p) => <span key={p} className={`absolute inset-x-0 border-t ${p === 100 ? 'border-slate-400' : 'border-line'}`} style={{ top: `${p}%` }} />)}
          {data.map((d, i) => (
            <div key={d.label} className="relative flex-1 min-w-0 flex items-end justify-center" onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)}>
              <div className={`w-3/5 max-w-6 rounded-t bg-primary ${active === null || active === i ? '' : 'opacity-50'}`} style={{ height: `${(d.value / top) * 100}%` }} />
              {active === i && <div className="absolute z-10 rounded-md bg-ink text-white text-xs px-2 py-1 whitespace-nowrap pointer-events-none" style={{ bottom: `min(calc(${(d.value / top) * 100}% + 6px), 170px)` }}><strong>{format(d.value)}</strong> {d.label}</div>}
            </div>
          ))}
        </div>
        <span />
        <div className="flex mt-2">{data.map((d, i) => <span key={d.label} className="flex-1 min-w-0 text-center text-xs text-muted truncate">{data.length <= 12 || i % Math.ceil(data.length / 10) === 0 ? d.label : ''}</span>)}</div>
      </div>
      <table className="sr-only"><caption>{title}</caption><tbody>{data.map((d) => <tr key={d.label}><th scope="row">{d.label}</th><td>{format(d.value)}</td></tr>)}</tbody></table>
    </figure>
  );
}
