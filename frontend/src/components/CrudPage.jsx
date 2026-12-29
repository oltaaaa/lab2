import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useAction } from '../lib/hooks.js';
import ListPage from './ListPage.jsx';
import RecordForm from './RecordForm.jsx';
import { Confirm, Dialog } from './ui.jsx';

/** List + create + edit + delete for one resource. */
export default function CrudPage({ path, noun, fields, editFields = fields, deleteText, deleteAction = 'Delete', toInitial = (r) => r, extraActions, header, ...list }) {
  const [open, setOpen] = useState(null); // { type: 'form' | 'delete', row }
  const [run, busy] = useAction();
  const close = () => setOpen(null);
  const save = async (body) => {
    const { row } = open;
    if (await run(row ? { path: `${path}/${row.id}`, method: 'PATCH', body } : { path, body }, row ? 'Changes saved' : `New ${noun} added`)) close();
  };
  return (
    <>
      {header}
      <ListPage path={path} {...list}
        action={<button className="btn-primary" onClick={() => setOpen({ type: 'form' })}><Plus size={16} />Add {noun}</button>}
        rowActions={(row) => (
          <>
            {extraActions?.(row)}
            <button className="btn-icon" aria-label={`Edit ${noun}`} title="Edit" onClick={() => setOpen({ type: 'form', row })}><Pencil size={16} /></button>
            <button className="btn-icon text-red-700" aria-label={`${deleteAction} ${noun}`} title={deleteAction} onClick={() => setOpen({ type: 'delete', row })}><Trash2 size={16} /></button>
          </>
        )} />
      {open?.type === 'form' && <Dialog wide={fields.length > 5} title={open.row ? `Edit ${noun}` : `Add ${noun}`} onClose={close}><RecordForm fields={open.row ? editFields : fields} initial={open.row && toInitial(open.row)} busy={busy} onCancel={close} onSubmit={save} /></Dialog>}
      {open?.type === 'delete' && <Confirm title={`${deleteAction} this ${noun}?`} text={deleteText ?? 'This cannot be undone. Records that are in use cannot be deleted.'} action={deleteAction} busy={busy} onClose={close} onConfirm={async () => { if (await run({ path: `${path}/${open.row.id}`, method: 'DELETE' }, 'Done')) close(); }} />}
    </>
  );
}
