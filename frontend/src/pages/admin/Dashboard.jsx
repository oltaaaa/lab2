import { lazy, Suspense } from 'react';
import { Link } from 'react-router';
import { Badge, Loaded, Spinner } from '../../components/ui.jsx';
import { useMoney } from '../../lib/hooks.js';
import { useGetQuery } from '../../store/api.js';

// Component-based code splitting: the chart is loaded after the numbers
const BarChart = lazy(() => import('../../components/BarChart.jsx'));
const ORDER = ['pending', 'confirmed', 'active', 'completed', 'cancelled'];
const monthName = (m) => new Date(`${m}-01T00:00`).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });

export default function Dashboard() {
  const money = useMoney();
  const query = useGetQuery({ path: 'admin/dashboard' });
  return (
    <Loaded query={query}>
      {({ data: { totals: t, revenueByMonth, bookingsByStatus, topCars } }) => {
        const total = bookingsByStatus.reduce((s, b) => s + b.total, 0);
        const stats = [
          ['Revenue this month', money(t.revenue_this_month)], ['Waiting for approval', t.pending_bookings, '/admin/bookings?status=pending'],
          ['Not yet paid', money(t.unpaid), '/admin/bookings?unpaid=true'], ['Cars on the road', `${t.cars_rented} of ${t.cars}`], ['In maintenance', t.cars_in_maintenance, '/admin/maintenance'], ['Customers', t.customers],
        ];
        return (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <dl className="grid grid-cols-2 xl:grid-cols-3 gap-4">
              {stats.map(([name, value, to]) => <div key={name} className="card p-4"><dt className="text-sm text-muted">{to ? <Link to={to} className="underline underline-offset-2">{name}</Link> : name}</dt><dd className="text-2xl font-bold mt-1">{value}</dd></div>)}
            </dl>
            <div className="grid xl:grid-cols-[2fr_1fr] gap-6">
              <section className="card p-5"><h2 className="font-bold mb-5">Payments received, last 6 months</h2><Suspense fallback={<Spinner />}><BarChart title="Payments received by month" data={revenueByMonth.map((r) => ({ label: monthName(r.month), value: r.revenue }))} format={money} /></Suspense></section>
              <section className="card p-5"><h2 className="font-bold mb-4">Bookings by status</h2>
                <ul className="space-y-4">{ORDER.map((s) => { const n = bookingsByStatus.find((b) => b.status === s)?.total ?? 0; return (
                  <li key={s}><div className="flex justify-between text-sm mb-1.5"><Badge status={s} /><span className="tabular-nums">{n}</span></div><div className="h-1.5 rounded bg-canvas"><div className="h-full rounded bg-primary" style={{ width: `${total ? (n / total) * 100 : 0}%` }} /></div></li>); })}</ul>
              </section>
            </div>
            <section className="card overflow-x-auto"><h2 className="font-bold p-5 pb-2">Most booked cars</h2>
              <table className="w-full text-sm"><thead className="text-left text-muted border-b border-line"><tr><th className="px-5 py-2">Car</th><th>Plate</th><th className="text-right">Bookings</th><th className="text-right px-5">Value</th></tr></thead>
                <tbody className="divide-y divide-line">{topCars.map((c) => <tr key={c.id}><td className="px-5 py-3 font-semibold">{c.car}</td><td>{c.plate_number}</td><td className="text-right tabular-nums">{c.bookings}</td><td className="text-right tabular-nums px-5">{money(c.value)}</td></tr>)}</tbody></table>
            </section>
          </div>
        );
      }}
    </Loaded>
  );
}
