import { useState } from 'react';
import ListPage from '../../components/ListPage.jsx';
import { Badge, Confirm } from '../../components/ui.jsx';
import { dateTime, label } from '../../lib/format.js';
import { useAction, useMoney } from '../../lib/hooks.js';

export default function Payments() {
  const money = useMoney();
  const [refund, setRefund] = useState(null);
  const [run, busy] = useAction();
  return (
    <>
      <ListPage title="Payments" path="payments" placeholder="Search customer, reference or #booking" emptyText="Record a payment from a booking, or clear the filters."
        filters={[{ name: 'method', label: 'Method', options: ['cash', 'card_terminal', 'bank_transfer'] }, { name: 'status', label: 'Status', options: ['completed', 'refunded'] }, { name: 'from', label: 'From', type: 'date' }, { name: 'to', label: 'Until', type: 'date' }, { name: 'minAmount', label: 'Lowest amount', type: 'number' }]}
        columns={[{ label: 'Date', sort: 'created_at', cell: (p) => dateTime(p.created_at) }, { label: 'Booking', cell: (p) => `#${p.booking_id}` }, { label: 'Customer', cell: (p) => p.customer }, { label: 'Car', cell: (p) => p.car }, { label: 'Method', cell: (p) => label(p.method) }, { label: 'Status', cell: (p) => <Badge status={p.status} /> }, { label: 'Amount', sort: 'amount', right: true, cell: (p) => money(p.amount) }]}
        rowActions={(p) => p.status === 'completed' && <button className="btn-plain" onClick={() => setRefund(p)}>Refund</button>} />
      {refund && <Confirm title="Mark as refunded?" text={`Give ${money(refund.amount)} back to ${refund.customer} first. This only records the refund and cannot be undone.`} action="Mark as refunded" busy={busy} onClose={() => setRefund(null)} onConfirm={async () => { if (await run({ path: `payments/${refund.id}/refund` }, 'Refund recorded')) setRefund(null); }} />}
    </>
  );
}
