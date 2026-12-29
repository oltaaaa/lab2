import { lazy, Suspense, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Empty, Field, Loaded, Select, Spinner } from '../../components/ui.jsx';
import { date, isoDay, label } from '../../lib/format.js';
import { useAction, useMoney } from '../../lib/hooks.js';
import { useGetQuery } from '../../store/api.js';
import { download } from '../../store/http.js';
import { toast } from '../../store/uiSlice.js';

const BarChart = lazy(() => import('../../components/BarChart.jsx'));
const PLAIN = ['count', 'days'];

function Builder({ options }) {
  const money = useMoney();
  const dispatch = useDispatch();
  const [run, busy] = useAction();
  const [form, setForm] = useState({ source: 'bookings', dimension: 'month', metrics: ['count', 'value'], from: isoDay(-180), to: isoDay(30), status: '', sort: 'dimension', order: 'asc' });
  const [report, setReport] = useState(null); // { request, data }
  const source = options.find((o) => o.key === form.source);
  const set = (changes) => setForm((f) => {
    const next = { ...f, ...changes };
    if (next.sort !== 'dimension' && !next.metrics.includes(next.sort)) next.sort = 'dimension';
    return next;
  });
  const choose = (list) => list.map((o) => ({ value: o.key, label: o.label }));
  const body = { ...form, status: form.status || null, metrics: source.metrics.map((m) => m.key).filter((k) => form.metrics.includes(k)) };
  const show = (key, v) => (PLAIN.includes(key) ? v : money(v));

  const submit = async (e) => {
    e.preventDefault();
    const res = await run({ path: 'reports/run', body });
    if (res) setReport({ request: body, data: res.data });
  };
  const save = (format) => download(`/reports/export/${format}`, report.request).catch((err) => dispatch(toast(err.message, 'error')));
  const r = report?.data;
  const first = r?.columns[1];

  return (
    <div className="grid lg:grid-cols-[280px_1fr] gap-6 items-start">
      <form onSubmit={submit} className="card p-5 space-y-4">
        <Field label="Report on"><Select options={choose(options)} value={form.source} onChange={(e) => { const s = options.find((o) => o.key === e.target.value); set({ source: s.key, dimension: 'month', metrics: s.metrics.slice(0, 2).map((m) => m.key), status: '' }); }} /></Field>
        <Field label="Group by"><Select options={choose(source.dimensions)} value={form.dimension} onChange={(e) => set({ dimension: e.target.value })} /></Field>
        <fieldset><legend className="text-sm font-semibold mb-1">Show</legend>{source.metrics.map((m) => <label key={m.key} className="flex items-center gap-2 text-sm py-1"><input type="checkbox" className="size-4 accent-primary" checked={form.metrics.includes(m.key)} onChange={(e) => set({ metrics: e.target.checked ? [...form.metrics, m.key] : form.metrics.filter((k) => k !== m.key) })} />{m.label}</label>)}</fieldset>
        <div className="grid grid-cols-2 gap-3"><Field label="From"><input type="date" className="input" required value={form.from} onChange={(e) => set({ from: e.target.value })} /></Field><Field label="Until"><input type="date" className="input" required min={form.from} value={form.to} onChange={(e) => set({ to: e.target.value })} /></Field></div>
        <Field label="Status"><Select placeholder="All" options={source.statuses} value={form.status} onChange={(e) => set({ status: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Sort by"><Select options={[{ value: 'dimension', label: 'Group' }, ...choose(source.metrics.filter((m) => form.metrics.includes(m.key)))]} value={form.sort} onChange={(e) => set({ sort: e.target.value })} /></Field>
          <Field label="Order"><Select options={[{ value: 'asc', label: 'Low to high' }, { value: 'desc', label: 'High to low' }]} value={form.order} onChange={(e) => set({ order: e.target.value })} /></Field>
        </div>
        <button className="btn-primary w-full" disabled={busy || form.metrics.length === 0}>Create report</button>
      </form>
      <div className="card p-5 min-w-0">
        {!r ? <Empty title="No report yet">Choose what to include, then create the report.</Empty> : (
          <>
            <div className="flex flex-wrap justify-between gap-3 mb-5">
              <div><h2 className="font-bold text-lg">{r.title}</h2><p className="text-sm text-muted">{date(r.from)} to {date(r.to)}{report.request.status && `, ${label(report.request.status).toLowerCase()} only`}</p></div>
              <div className="flex gap-2">{['csv', 'xlsx', 'json'].map((f) => <button key={f} className="btn-plain" onClick={() => save(f)}>{f === 'xlsx' ? 'Excel' : f.toUpperCase()}</button>)}</div>
            </div>
            {r.rows.length === 0 ? <Empty title="No data in this period">Try a longer period or another status.</Empty> : (
              <>
                {r.rows.length <= 31 && <><p className="text-sm font-semibold mb-4">{first.label}</p><Suspense fallback={<Spinner />}><BarChart title={first.label} data={r.rows.map((row) => ({ label: String(row.dimension), value: Number(row[first.key]) }))} format={(v) => show(first.key, v)} /></Suspense></>}
                <div className="overflow-x-auto mt-6"><table className="w-full text-sm"><thead className="text-left text-muted border-b border-line"><tr>{r.columns.map((c, i) => <th key={c.key} className={`py-2 pr-4 ${i ? 'text-right' : ''}`}>{c.label}</th>)}</tr></thead>
                  <tbody className="divide-y divide-line">{r.rows.map((row) => <tr key={row.dimension}>{r.columns.map((c, i) => <td key={c.key} className={`py-2 pr-4 ${i ? 'text-right tabular-nums' : ''}`}>{i ? show(c.key, row[c.key]) : row.dimension}</td>)}</tr>)}</tbody></table></div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
export default function Reports() {
  const query = useGetQuery({ path: 'reports/options' });
  return <section className="space-y-5"><h1 className="text-2xl font-bold">Reports</h1><Loaded query={query}>{({ data }) => <Builder options={data} />}</Loaded></section>;
}
