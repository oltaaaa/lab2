import { ArrowDown, ArrowUp, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDebounced, useListState } from '../lib/hooks.js';
import { useGetQuery } from '../store/api.js';
import { Empty, Loaded, Pagination, Select } from './ui.jsx';

export function SearchBox({ value, onChange, placeholder }) {
  const [text, setText] = useState(value ?? '');
  const settled = useDebounced(text);
  useEffect(() => { if (settled !== (value ?? '')) onChange(settled); }, [settled]); // eslint-disable-line
  useEffect(() => { if (!value) setText(''); }, [value]);
  return (
    <label className="relative block flex-1 min-w-52">
      <span className="sr-only">{placeholder}</span>
      <Search size={16} className="absolute left-3 top-3 text-muted" />
      <input type="search" className="input pl-9" placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
    </label>
  );
}

/** Admin list: advanced search, filters, sortable columns and pages, all handled by the server. */
export default function ListPage({ title, action, path, columns, filters = [], placeholder = 'Search', params, rowActions, emptyText = 'Try another search or clear the filters.' }) {
  const [state, set, clear] = useListState();
  const query = useGetQuery({ path, params: { ...params, ...state } });
  const filtered = Object.keys(state).some((k) => !['page', 'sort', 'order', 'tab'].includes(k));
  const sortBy = (key) => set({ sort: key, order: state.sort === key && state.order !== 'desc' ? 'desc' : 'asc' });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">{title}</h1>{action}</div>
      <div className="card p-3 flex flex-wrap gap-3 items-end">
        <SearchBox value={state.q} onChange={(q) => set({ q })} placeholder={placeholder} />
        {filters.map((f) => (
          <label key={f.name} className="block text-xs text-muted w-full sm:w-40">
            {f.label}
            {f.options
              ? <Select options={f.options} placeholder="All" value={state[f.name] ?? ''} onChange={(e) => set({ [f.name]: e.target.value })} />
              : <input className="input" type={f.type ?? 'text'} min={f.type === 'number' ? 0 : undefined} value={state[f.name] ?? ''} onChange={(e) => set({ [f.name]: e.target.value })} />}
          </label>
        ))}
        {filtered && <button className="btn-plain" onClick={clear}>Clear</button>}
      </div>
      <Loaded query={query}>
        {({ data, meta }) => (
          <>
            <div className={`card relative overflow-x-auto ${query.isFetching ? 'opacity-60' : ''}`}>
              {data.length === 0 ? <Empty title="Nothing found">{emptyText}</Empty> : (
                <table className="w-full text-sm">
                  <thead className="text-left text-muted border-b border-line">
                    <tr>
                      {columns.map((c) => (
                        <th key={c.label} className={`px-3 py-3 font-semibold whitespace-nowrap ${c.right ? 'text-right' : ''}`} aria-sort={state.sort === c.sort && c.sort ? (state.order === 'desc' ? 'descending' : 'ascending') : undefined}>
                          {c.sort ? (
                            <button className="inline-flex items-center gap-1 font-semibold hover:text-ink" onClick={() => sortBy(c.sort)}>
                              {c.label}{state.sort === c.sort && (state.order === 'desc' ? <ArrowDown size={13} /> : <ArrowUp size={13} />)}
                            </button>
                          ) : c.label}
                        </th>
                      ))}
                      {rowActions && <th><span className="sr-only">Actions</span></th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.map((row) => (
                      <tr key={row.id} className="hover:bg-canvas">
                        {columns.map((c) => <td key={c.label} className={`px-3 py-3 ${c.right ? 'text-right tabular-nums whitespace-nowrap' : ''}`}>{c.cell(row)}</td>)}
                        {rowActions && <td className="px-3 py-2"><div className="flex justify-end gap-1">{rowActions(row)}</div></td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <p className="text-sm text-muted">{meta.total} {meta.total === 1 ? 'record' : 'records'}</p>
            <Pagination meta={meta} onPage={(page) => set({ page })} />
          </>
        )}
      </Loaded>
    </section>
  );
}
