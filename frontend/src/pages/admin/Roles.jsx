import { useState } from 'react';
import RecordForm from '../../components/RecordForm.jsx';
import { Confirm, Dialog, Loaded } from '../../components/ui.jsx';
import { useAction } from '../../lib/hooks.js';
import { useGetQuery } from '../../store/api.js';

const SYSTEM = ['Admin', 'Manager', 'User'];
export default function Roles() {
  const query = useGetQuery({ path: 'roles' });
  const { data: permissions } = useGetQuery({ path: 'roles/permissions' });
  const [open, setOpen] = useState(null);
  const [run, busy] = useAction();
  const close = () => setOpen(null);
  const options = (permissions?.data ?? []).map((p) => ({ value: p.name, label: p.description }));
  const fields = (role) => [...(SYSTEM.includes(role?.name) ? [] : [{ name: 'name', label: 'Name', required: true, maxLength: 50 }]), { name: 'description', label: 'Description', maxLength: 500 }, { name: 'permissions', label: 'This role can', type: 'multi', options }];
  const save = async (body) => { if (await run(open.role ? { path: `roles/${open.role.id}`, method: 'PATCH', body } : { path: 'roles', body }, 'Role saved')) close(); };
  return (
    <section className="space-y-5">
      <div className="flex justify-between items-center"><h1 className="text-2xl font-bold">Roles</h1><button className="btn-primary" onClick={() => setOpen({ type: 'form' })}>Add role</button></div>
      <Loaded query={query}>
        {({ data }) => (
          <ul className="card divide-y divide-line">{data.map((r) => (
            <li key={r.id} className="p-5 flex flex-wrap gap-4 justify-between">
              <div className="max-w-2xl"><p className="font-bold">{r.name} <span className="font-normal text-sm text-muted">{r.users_count} {r.users_count === 1 ? 'user' : 'users'}</span></p><p className="text-sm">{r.description}</p>
                <p className="text-sm text-muted mt-2">{r.name === 'Admin' ? 'Everything' : r.permissions.map((p) => options.find((o) => o.value === p)?.label ?? p).join(', ') || 'Customer pages only'}</p></div>
              <div className="flex gap-2">{r.name !== 'Admin' && <button className="btn-plain" onClick={() => setOpen({ type: 'form', role: r })}>Edit</button>}{!SYSTEM.includes(r.name) && <button className="btn-danger" onClick={() => setOpen({ type: 'delete', role: r })}>Delete</button>}</div>
            </li>
          ))}</ul>
        )}
      </Loaded>
      {open?.type === 'form' && <Dialog wide title={open.role ? `Edit ${open.role.name}` : 'Add role'} onClose={close}><RecordForm fields={fields(open.role)} initial={open.role} busy={busy} onCancel={close} onSubmit={save} /></Dialog>}
      {open?.type === 'delete' && <Confirm title={`Delete ${open.role.name}?`} text="This cannot be undone." action="Delete" busy={busy} onClose={close} onConfirm={async () => { if (await run({ path: `roles/${open.role.id}`, method: 'DELETE' }, 'Role deleted')) close(); }} />}
    </section>
  );
}
