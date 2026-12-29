import { Field, Loaded, Select } from '../../components/ui.jsx';
import { label } from '../../lib/format.js';
import { useAction } from '../../lib/hooks.js';
import { useGetQuery } from '../../store/api.js';

export default function Settings() {
  const query = useGetQuery({ path: 'settings' });
  const [run, busy] = useAction();
  return (
    <section className="space-y-5 max-w-2xl">
      <h1 className="text-2xl font-bold">Settings</h1>
      <Loaded query={query}>
        {({ data }) => <div className="card divide-y divide-line">{data.map((s) => (
          <form key={`${s.key}${s.updated_at}`} className="p-4 flex gap-3 items-end" onSubmit={(e) => { e.preventDefault(); run({ path: `settings/${s.key}`, method: 'PUT', body: { value: new FormData(e.target).get('value') } }, 'Setting saved'); }}>
            <Field label={label(s.key)} className="flex-1" hint={s.description}>{['true', 'false'].includes(s.value) ? <Select name="value" defaultValue={s.value} options={[{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }]} /> : <input className="input" name="value" required defaultValue={s.value} />}</Field>
            <button className="btn-plain mb-5" disabled={busy}>Save</button>
          </form>
        ))}</div>}
      </Loaded>
    </section>
  );
}
