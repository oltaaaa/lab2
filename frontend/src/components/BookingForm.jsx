import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { date, daysBetween, isoDay } from '../lib/format.js';
import { useAction, useMoney, useOptions, useSettings } from '../lib/hooks.js';
import { useGetQuery } from '../store/api.js';
import { authFetch, readError } from '../store/http.js';
import { Field, Select } from './ui.jsx';

export default function BookingForm({ car }) {
  const user = useSelector((s) => s.auth.user);
  const location = useLocation();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const money = useMoney();
  const settings = useSettings();
  const [run, busy] = useAction();
  const locations = useOptions('locations');
  const { data: extras } = useGetQuery({ path: 'extras', params: { limit: 100 } });
  const { data: plans } = useGetQuery({ path: 'insurance', params: { limit: 100, sort: 'price_per_day' } });
  const { data: taken } = useGetQuery({ path: `cars/${car.id}/availability` }, { refetchOnMountOrArgChange: true });

  const [form, setForm] = useState({
    start_date: search.get('from') ?? isoDay(1), end_date: search.get('to') ?? isoDay(4),
    pickup_location_id: car.location_id, dropoff_location_id: car.location_id, insurance_plan_id: '', notes: '',
  });
  const [chosen, setChosen] = useState({});
  const [promo, setPromo] = useState({ code: '', applied: null, error: '' });
  const set = (k) => (e) => setForm((f) => { const n = { ...f, [k]: e.target.value }; if (n.end_date < n.start_date) n.end_date = n.start_date; return n; });

  if (car.status !== 'available') return <div className="card p-5"><p className="font-bold">Not available now</p><p className="text-sm text-muted mt-1">This car is being serviced. Please choose another one.</p></div>;

  const days = daysBetween(form.start_date, form.end_date);
  const plan = plans?.data.find((p) => p.id === Number(form.insurance_plan_id));
  const extrasPerDay = (extras?.data ?? []).reduce((sum, e) => sum + (chosen[e.id] ?? 0) * e.price_per_day, 0);
  const subtotal = days * (car.daily_rate + (plan?.price_per_day ?? 0) + extrasPerDay);
  const discount = subtotal * ((promo.applied?.discount_percent ?? 0) / 100);
  const clash = taken?.data.find((r) => r.start_date <= form.end_date && r.end_date >= form.start_date);

  const applyPromo = async () => {
    const res = await authFetch(`/promotions/check/${encodeURIComponent(promo.code.trim())}`);
    setPromo(res.ok ? { ...promo, applied: (await res.json()).data, error: '' } : { ...promo, applied: null, error: (await readError(res)).message });
  };
  const submit = async (e) => {
    e.preventDefault();
    const ok = await run({
      path: 'bookings',
      body: { ...form, car_id: car.id, insurance_plan_id: form.insurance_plan_id || null, promo_code: promo.applied?.code ?? null, extras: Object.entries(chosen).filter(([, q]) => q > 0).map(([id, quantity]) => ({ id, quantity })) },
    }, 'Your booking was sent');
    if (ok) navigate('/bookings');
  };

  return (
    <form onSubmit={submit} className="card p-5 space-y-4">
      <p><span className="text-2xl font-bold">{money(car.daily_rate)}</span><span className="text-muted"> a day</span></p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Pick-up"><input type="date" className="input" required min={isoDay()} value={form.start_date} onChange={set('start_date')} /></Field>
        <Field label="Return"><input type="date" className="input" required min={form.start_date} value={form.end_date} onChange={set('end_date')} /></Field>
      </div>
      {clash && <p role="alert" className="text-sm rounded-box bg-amber-50 text-amber-900 p-3">Already booked from {date(clash.start_date)} to {date(clash.end_date)}. Please choose other dates.</p>}
      <Field label="Pick-up office"><Select options={locations} value={form.pickup_location_id} onChange={set('pickup_location_id')} /></Field>
      <Field label="Return office"><Select options={locations} value={form.dropoff_location_id} onChange={set('dropoff_location_id')} /></Field>
      <Field label="Insurance" hint={plan?.description}>
        <Select placeholder="No extra insurance" options={(plans?.data ?? []).map((p) => ({ value: p.id, label: `${p.name}, ${money(p.price_per_day)} a day` }))} value={form.insurance_plan_id} onChange={set('insurance_plan_id')} />
      </Field>
      <fieldset>
        <legend className="text-sm font-semibold mb-1">Extras</legend>
        {extras?.data.map((e) => (
          <label key={e.id} className="flex items-center gap-3 text-sm py-1.5">
            <span className="flex-1">{e.name} <span className="text-muted">{money(e.price_per_day)} a day</span></span>
            <select className="input w-16 h-8 px-2" value={chosen[e.id] ?? 0} onChange={(ev) => setChosen({ ...chosen, [e.id]: Number(ev.target.value) })} aria-label={`${e.name}, quantity`}>{[0, 1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select>
          </label>
        ))}
      </fieldset>
      {user && (
        <Field label="Promo code" hint={promo.error || (promo.applied && `${promo.applied.discount_percent}% off applied`)}>
          <span className="flex gap-2">
            <input className="input uppercase" value={promo.code} maxLength={40} onChange={(e) => setPromo({ code: e.target.value, applied: null, error: '' })} />
            <button type="button" className="btn-plain" disabled={!promo.code.trim()} onClick={applyPromo}>Apply</button>
          </span>
        </Field>
      )}
      <Field label="Note"><textarea className="input" rows={2} maxLength={1000} value={form.notes} onChange={set('notes')} /></Field>
      <dl className="border-t border-line pt-3 text-sm space-y-1">
        <div className="flex justify-between"><dt>{days} {days === 1 ? 'day' : 'days'}</dt><dd className="tabular-nums">{money(subtotal)}</dd></div>
        {discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd className="tabular-nums">-{money(discount)}</dd></div>}
        <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{money(subtotal - discount)}</dd></div>
      </dl>
      {user ? <button className="btn-primary w-full" disabled={busy || Boolean(clash) || days > Number(settings.max_booking_days)}>Book this car</button>
        : <Link to="/login" state={{ from: location.pathname + location.search }} className="btn-primary w-full">Sign in to book</Link>}
      <p className="text-xs text-muted">You pay at the office. A booking can last up to {settings.max_booking_days} days.</p>
    </form>
  );
}
