import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Loaded } from '../../components/ui.jsx';
import { useGetQuery, useSendMutation } from '../../store/api.js';
import { download } from '../../store/http.js';
import { toast } from '../../store/uiSlice.js';

export default function DataTransfer() {
  const query = useGetQuery({ path: 'data-transfer' });
  const [send, { isLoading }] = useSendMutation();
  const dispatch = useDispatch();
  const [result, setResult] = useState(null);

  const save = (key, format) => download(`/data-transfer/${key}/export/${format}`).catch((e) => dispatch(toast(e.message, 'error')));
  const upload = async (list, e) => {
    const body = new FormData();
    body.append('file', e.target.files[0]);
    e.target.value = '';
    const res = await send({ path: `data-transfer/${list.key}/import`, body });
    setResult(res.error ? { list: list.label, error: res.error } : { list: list.label, ...res.data.data });
  };
  return (
    <section className="space-y-5">
      <div><h1 className="text-2xl font-bold">Import and export</h1><p className="text-muted mt-1 max-w-prose">Export a list, change it in Excel, and import it again. Rows with an existing name are updated and new names are added. If one row has a mistake, nothing is saved.</p></div>
      {result && (
        <div role="status" className={`card p-4 text-sm ${result.error ? 'border-red-300' : 'border-emerald-300'}`}>
          <p className="font-bold">{result.list}: {result.error ? result.error.message : `${result.created} added, ${result.updated} updated`}</p>
          {result.error?.details && <ul className="mt-2 list-disc pl-5">{result.error.details.map((d, i) => <li key={i}>Record {d.row}, {d.field || 'row'}: {d.message}</li>)}</ul>}
        </div>
      )}
      <Loaded query={query}>
        {({ data }) => (
          <ul className="card divide-y divide-line">
            {data.map((l) => (
              <li key={l.key} className="p-4 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-56"><p className="font-bold">{l.label}</p><p className="text-xs text-muted">{l.columns.join(', ')}</p></div>
                {['csv', 'xlsx', 'json'].map((f) => <button key={f} className="btn-plain" onClick={() => save(l.key, f)} aria-label={`Export ${l.label} as ${f}`}>{f === 'xlsx' ? 'Excel' : f.toUpperCase()}</button>)}
                <span className="w-24 text-right">{l.can_import && <label className={`btn-primary cursor-pointer ${isLoading ? 'opacity-50' : ''}`}>Import<input type="file" className="sr-only" accept=".csv,.xlsx,.json" disabled={isLoading} aria-label={`Import ${l.label}`} onChange={(e) => upload(l, e)} /></label>}</span>
              </li>
            ))}
          </ul>
        )}
      </Loaded>
    </section>
  );
}
