import { useState } from 'react';
import { useSelector } from 'react-redux';
import BookingSummary from '../../components/BookingSummary.jsx';
import ListPage from '../../components/ListPage.jsx';
import RecordForm from '../../components/RecordForm.jsx';
import { Badge, Dialog, Field } from '../../components/ui.jsx';
import { date } from '../../lib/format.js';
import { useAction, useMoney, useOptions } from '../../lib/hooks.js';
import { selectCan } from '../../store/authSlice.js';

const NEXT = { pending: [['confirmed', 'Confirm'], ['cancelled', 'Decline']], confirmed: [['active', 'Hand over the car'], ['cancelled', 'Cancel booking']], active: [['completed', 'Car returned']], completed: [], cancelled: [] };

function Actions({ booking: b }) {
  const [run, busy] = useAction();
  const [note, setNote] = useState('');
  const canPay = useSelector(selectCan('payments.manage'));
  const due = Math.round((b.total - b.paid) * 100) / 100;
  return (
    <>
      {NEXT[b.status].length > 0 && (
        <div className="border-t border-line pt-4 space-y-3">
          <Field label="Note for the customer"><input className="input" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          <div className="flex flex-wrap gap-2">{NEXT[b.status].map(([status, text]) => <button key={status} disabled={busy} className={status === 'cancelled' ? 'btn-danger' : 'btn-primary'} onClick={() => run({ path: `bookings/${b.id}/status`, method: 'PATCH', body: { status, note: note || null } }, `Booking #${b.id} is ${status}`)}>{text}</button>)}</div>
        </div>
      )}
      {canPay && due > 0 && b.status !== 'cancelled' && (
        <div className="border-t border-line pt-4"><h3 className="font-bold mb-3">Record a payment</h3>
          <RecordForm key={due} busy={busy} submitText="Record payment" initial={{ amount: due, method: 'cash' }}
            fields={[{ name: 'amount', label: 'Amount', type: 'number', min: 0.01, max: due, step: 0.01, required: true }, { name: 'method', label: 'Method', type: 'select', required: true, options: ['cash', 'card_terminal', 'bank_transfer'] }, { name: 'reference', label: 'Reference', maxLength: 120, wide: true }]}
            onSubmit={(v) => run({ path: 'payments', body: { ...v, booking_id: b.id } }, 'Payment recorded')} />
        </div>
      )}
    </>
  );
}

export default function Bookings() {
  const money = useMoney();
  const locations = useOptions('locations');
  const [open, setOpen] = useState(null);
  return (
    <>
      <ListPage title="Bookings" path="bookings" placeholder="Search customer, car, plate or #number"
        filters={[{ name: 'status', label: 'Status', options: ['pending', 'confirmed', 'active', 'completed', 'cancelled'] }, { name: 'locationId', label: 'Pick-up office', options: locations }, { name: 'unpaid', label: 'Payment', options: [{ value: 'true', label: 'Not fully paid' }, { value: 'false', label: 'Paid or cancelled' }] }, { name: 'from', label: 'Starts from', type: 'date' }, { name: 'to', label: 'Starts until', type: 'date' }]}
        columns={[
          { label: 'Booking', sort: 'created_at', cell: (b) => <button className="font-bold text-primary" onClick={() => setOpen(b.id)}>#{b.id}</button> },
          { label: 'Customer', sort: 'customer', cell: (b) => <>{b.customer}<br /><span className="text-muted">{b.customer_email}</span></> },
          { label: 'Car', cell: (b) => <>{b.car}<br /><span className="text-muted">{b.plate_number}</span></> },
          { label: 'Dates', sort: 'start_date', cell: (b) => <span className="whitespace-nowrap">{date(b.start_date)}<br /><span className="text-muted">to {date(b.end_date)}</span></span> },
          { label: 'Status', sort: 'status', cell: (b) => <Badge status={b.status} /> }, { label: 'Total', sort: 'total', right: true, cell: (b) => <>{money(b.total)}<br /><span className="text-muted">{money(b.paid)} paid</span></> },
        ]}
        rowActions={(b) => <button className="btn-plain" onClick={() => setOpen(b.id)}>Open</button>} />
      {open && <Dialog title={`Booking #${open}`} onClose={() => setOpen(null)}><BookingSummary id={open}>{(b) => <Actions key={b.status} booking={b} />}</BookingSummary></Dialog>}
    </>
  );
}
