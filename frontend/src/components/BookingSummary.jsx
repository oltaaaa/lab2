import { date, dateTime, daysBetween, label } from '../lib/format.js';
import { useMoney } from '../lib/hooks.js';
import { useGetQuery } from '../store/api.js';
import { Badge, Loaded } from './ui.jsx';

/** Full booking details; used by the customer and by staff. */
export default function BookingSummary({ id, children }) {
  const money = useMoney();
  const query = useGetQuery({ path: `bookings/${id}` });
  return (
    <Loaded query={query}>
      {({ data: b }) => {
        const days = daysBetween(b.start_date, b.end_date);
        const lines = [[b.car, b.daily_rate], ...(b.insurance_plan ? [[`${b.insurance_plan} insurance`, b.insurance_rate]] : []), ...b.extras.map((e) => [`${e.name} x${e.quantity}`, e.price_per_day * e.quantity])];
        return (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center gap-3"><Badge status={b.status} /><span>{date(b.start_date)} to {date(b.end_date)}</span><span className="text-muted">{b.plate_number}</span></div>
            <p>{b.pickup_location === b.dropoff_location ? `Pick-up and return: ${b.pickup_location}` : `From ${b.pickup_location} to ${b.dropoff_location}`}<br />{b.customer}, {b.customer_email} {b.customer_phone}</p>
            {b.notes && <p className="rounded-box bg-canvas p-3 whitespace-pre-line">{b.notes}</p>}
            <table className="w-full"><tbody>
              {lines.map(([name, perDay]) => <tr key={name}><td className="py-1">{name}, {days} x {money(perDay)}</td><td className="text-right tabular-nums">{money(perDay * days)}</td></tr>)}
              {b.discount_percent > 0 && <tr><td className="py-1">{b.promo_code}, {b.discount_percent}% off</td><td className="text-right tabular-nums">-{money(b.subtotal - b.total)}</td></tr>}
              <tr className="font-bold border-t border-line"><td className="py-2">Total</td><td className="text-right tabular-nums">{money(b.total)}</td></tr>
              <tr><td>Paid</td><td className="text-right tabular-nums">{money(b.paid)}</td></tr>
            </tbody></table>
            <div><h3 className="font-bold mb-2">History</h3><ol className="space-y-1">{b.history.map((h, i) => <li key={i}>{label(h.new_status)}<span className="text-muted">, {dateTime(h.created_at)}{h.note && `. ${h.note}`}</span></li>)}</ol></div>
            {children?.(b)}
          </div>
        );
      }}
    </Loaded>
  );
}
