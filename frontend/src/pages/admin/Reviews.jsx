import { useState } from 'react';
import ListPage from '../../components/ListPage.jsx';
import { Badge, Confirm, Stars } from '../../components/ui.jsx';
import { date } from '../../lib/format.js';
import { useAction } from '../../lib/hooks.js';

export default function Reviews() {
  const [run, busy] = useAction();
  const [remove, setRemove] = useState(null);
  return (
    <>
      <ListPage title="Reviews" path="reviews" placeholder="Search comment, customer or car"
        filters={[{ name: 'isApproved', label: 'Visibility', options: [{ value: 'false', label: 'Waiting or hidden' }, { value: 'true', label: 'On the website' }] }, { name: 'rating', label: 'Rating', options: [5, 4, 3, 2, 1].map((n) => ({ value: n, label: `${n} of 5` })) }]}
        columns={[{ label: 'Date', sort: 'created_at', cell: (r) => <span className="whitespace-nowrap">{date(r.created_at)}</span> }, { label: 'Rating', sort: 'rating', cell: (r) => <Stars value={r.rating} /> }, { label: 'Review', cell: (r) => <><strong>{r.car}</strong><br />{r.comment}</> }, { label: 'Customer', cell: (r) => r.customer }, { label: 'Status', cell: (r) => <Badge status={r.is_approved ? 'approved' : 'hidden'} /> }]}
        rowActions={(r) => <><button className="btn-plain" disabled={busy} onClick={() => run({ path: `reviews/${r.id}`, method: 'PATCH', body: { is_approved: !r.is_approved } }, r.is_approved ? 'Review hidden' : 'Review is on the website')}>{r.is_approved ? 'Hide' : 'Approve'}</button><button className="btn-danger" onClick={() => setRemove(r)}>Delete</button></>} />
      {remove && <Confirm title="Delete this review?" text="This cannot be undone. To keep it but take it off the website, hide it instead." action="Delete" busy={busy} onClose={() => setRemove(null)} onConfirm={async () => { if (await run({ path: `reviews/${remove.id}`, method: 'DELETE' }, 'Review deleted')) setRemove(null); }} />}
    </>
  );
}
