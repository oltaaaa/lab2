import { useState } from 'react';
import ListPage from '../../components/ListPage.jsx';
import { Dialog } from '../../components/ui.jsx';
import { dateTime, label } from '../../lib/format.js';

const Json = ({ title, value }) => value && <div><h3 className="font-bold text-sm mb-1">{title}</h3><pre className="text-xs bg-canvas rounded-box p-3 overflow-x-auto">{JSON.stringify(value, null, 2)}</pre></div>;
export default function Audit() {
  const [open, setOpen] = useState(null);
  return (
    <>
      <ListPage title="Audit log" path="audit" placeholder="Search action, record or person"
        filters={[{ name: 'action', label: 'Action', options: ['create', 'update', 'delete', 'change_status', 'refund', 'login', 'login_failed', 'register', 'change_password', 'approve', 'hide', 'upload', 'import', 'export'] }, { name: 'entity', label: 'Record', options: ['booking', 'payment', 'car', 'user', 'role', 'cms', 'setting', 'maintenance', 'review', 'report'] }, { name: 'from', label: 'From', type: 'date' }, { name: 'to', label: 'Until', type: 'date' }]}
        columns={[{ label: 'Time', sort: 'created_at', cell: (a) => <span className="whitespace-nowrap">{dateTime(a.created_at)}</span> }, { label: 'Person', cell: (a) => a.user_name ?? 'Unknown' }, { label: 'Action', sort: 'action', cell: (a) => label(a.action) }, { label: 'Record', sort: 'entity', cell: (a) => `${label(a.entity)} ${a.entity_id ?? ''}` }, { label: 'IP address', cell: (a) => a.ip_address }]}
        rowActions={(a) => (a.old_value || a.new_value) && <button className="btn-plain" onClick={() => setOpen(a)}>Changes</button>} />
      {open && <Dialog wide title={`${label(open.action)} ${open.entity} ${open.entity_id ?? ''}`} onClose={() => setOpen(null)}><div className="grid md:grid-cols-2 gap-4"><Json title="Before" value={open.old_value} /><Json title="After" value={open.new_value} /></div></Dialog>}
    </>
  );
}
