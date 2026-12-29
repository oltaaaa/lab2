import { useState } from 'react';
import { Link } from 'react-router';
import BookingSummary from '../../components/BookingSummary.jsx';
import CarImage from '../../components/CarImage.jsx';
import RecordForm from '../../components/RecordForm.jsx';
import { Badge, Confirm, Dialog, Empty, Loaded, Pagination, Select } from '../../components/ui.jsx';
import { date } from '../../lib/format.js';
import { useAction, useListState, useMoney } from '../../lib/hooks.js';
import { useGetQuery } from '../../store/api.js';

export default function MyBookings() {
  const [state, set] = useListState();
  const query = useGetQuery({ path: 'bookings/mine', params: { ...state, limit: 10 } });
  const [open, setOpen] = useState(null); // { type: 'details' | 'cancel' | 'review', booking }
  const [run, busy] = useAction();
  const money = useMoney();
  const close = () => setOpen(null);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-3xl font-bold">My bookings</h1>
        <div className="w-44"><Select aria-label="Status" placeholder="All statuses" options={['pending', 'confirmed', 'active', 'completed', 'cancelled']} value={state.status ?? ''} onChange={(e) => set({ status: e.target.value })} /></div>
      </div>
      <Loaded query={query}>
        {({ data, meta }) => (
          <>
            {data.length === 0 && <div className="card"><Empty title="No bookings here"><Link to="/cars" className="btn-primary mt-4">Browse cars</Link></Empty></div>}
            {data.map((b) => (
              <article key={b.id} className="card p-4 flex flex-col sm:flex-row gap-4">
                <CarImage car={b} className="sm:w-44 aspect-[26/15] rounded-box self-start" />
                <div className="flex-1">
                  <div className="flex justify-between gap-3"><h2 className="font-bold">{b.car}</h2><Badge status={b.status} /></div>
                  <p className="text-sm text-muted mt-1">{date(b.start_date)} to {date(b.end_date)}, {b.pickup_location}</p>
                  <p className="mt-2 font-bold">{money(b.total)}{b.paid > 0 && <span className="text-sm font-normal text-muted"> ({money(b.paid)} paid)</span>}</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <button className="btn-plain" onClick={() => setOpen({ type: 'details', booking: b })}>Details</button>
                    {['pending', 'confirmed'].includes(b.status) && <button className="btn-danger" onClick={() => setOpen({ type: 'cancel', booking: b })}>Cancel booking</button>}
                    {b.status === 'completed' && !b.reviewed && <button className="btn-primary" onClick={() => setOpen({ type: 'review', booking: b })}>Write a review</button>}
                  </div>
                </div>
              </article>
            ))}
            <Pagination meta={meta} onPage={(page) => set({ page })} />
          </>
        )}
      </Loaded>
      {open?.type === 'details' && <Dialog title={`Booking #${open.booking.id}`} onClose={close}><BookingSummary id={open.booking.id} /></Dialog>}
      {open?.type === 'cancel' && (
        <Confirm title="Cancel this booking?" text={`${open.booking.car}, ${date(open.booking.start_date)}. The car becomes free for other customers.`} action="Cancel booking" busy={busy} onClose={close}
          onConfirm={async () => { if (await run({ path: `bookings/${open.booking.id}/cancel`, body: {} }, 'Booking cancelled')) close(); }} />
      )}
      {open?.type === 'review' && (
        <Dialog title={`Review ${open.booking.car}`} onClose={close}>
          <RecordForm busy={busy} submitText="Send review" onCancel={close}
            fields={[{ name: 'rating', label: 'Rating', type: 'select', required: true, wide: true, options: [5, 4, 3, 2, 1].map((n) => ({ value: n, label: `${n} of 5` })) }, { name: 'comment', label: 'Comment', type: 'textarea', maxLength: 1000 }]}
            onSubmit={async (v) => { if (await run({ path: 'reviews', body: { ...v, booking_id: open.booking.id } }, 'Thank you. The review appears after approval.')) close(); }} />
        </Dialog>
      )}
    </div>
  );
}
