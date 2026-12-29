import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import RecordForm from '../../components/RecordForm.jsx';
import { Field, Spinner } from '../../components/ui.jsx';
import { useAction, useCms } from '../../lib/hooks.js';

const t = (name, label, more) => ({ name, label, maxLength: 160, wide: true, ...more });
const area = (name, label, rows = 4) => ({ name, label, type: 'textarea', rows, maxLength: 4000 });
const BLOCKS = {
  hero: ['Top of the home page', [t('badge', 'Small line above the title'), t('title', 'Title', { required: true }), area('subtitle', 'Text', 3), t('button_text', 'Search button', { required: true })]],
  announcement: ['Announcement bar', [{ name: 'enabled', label: 'Show the bar', type: 'checkbox', wide: true }, t('text', 'Text')]],
  welcome: ['Welcome text', [t('title', 'Title'), area('text', 'Text')]],
  cta: ['Closing banner', [t('title', 'Title'), t('text', 'Text'), t('button_text', 'Button', { required: true })]],
  about: ['About page', [t('title', 'Title', { required: true }), area('body', 'Text', 10)]],
  footer: ['Footer', [t('text', 'Text')]],
};
const SECTION_NAMES = { welcome: 'Welcome text', categories: 'Car types', featured: 'Popular cars', steps: 'How it works', reviews: 'Customer reviews', locations: 'Offices', cta: 'Closing banner' };
const swap = (list, i, j) => { const next = [...list]; [next[i], next[j]] = [next[j], next[i]]; return next; };

function Sections({ value, save, busy }) {
  const [order, setOrder] = useState(value.order);
  return (
    <>
      <p className="text-sm text-muted mb-4">Choose what the home page shows and in which order.</p>
      <ul className="divide-y divide-line border-y border-line">
        {order.map((s, i) => (
          <li key={s.key} className="flex items-center gap-2 py-2">
            <label className="flex-1 flex items-center gap-3 text-sm font-semibold"><input type="checkbox" className="size-4 accent-primary" checked={s.visible} onChange={(e) => setOrder(order.map((o) => (o.key === s.key ? { ...o, visible: e.target.checked } : o)))} />{SECTION_NAMES[s.key]}</label>
            <button className="btn-icon disabled:opacity-30" disabled={i === 0} aria-label={`Move ${SECTION_NAMES[s.key]} up`} onClick={() => setOrder(swap(order, i, i - 1))}><ArrowUp size={16} /></button>
            <button className="btn-icon disabled:opacity-30" disabled={i === order.length - 1} aria-label={`Move ${SECTION_NAMES[s.key]} down`} onClick={() => setOrder(swap(order, i, i + 1))}><ArrowDown size={16} /></button>
          </li>
        ))}
      </ul>
      <div className="text-right mt-4"><button className="btn-primary" disabled={busy} onClick={() => save({ order })}>Publish</button></div>
    </>
  );
}
function Steps({ value, save, busy }) {
  const [title, setTitle] = useState(value.title);
  const [items, setItems] = useState(value.items);
  const edit = (i, k) => (e) => setItems(items.map((it, n) => (n === i ? { ...it, [k]: e.target.value } : it)));
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save({ title, items }); }}>
      <Field label="Title"><input className="input" maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
      {items.map((it, i) => (
        <div key={i} className="grid sm:grid-cols-[1fr_2fr_auto] gap-2 items-end">
          <Field label={`Step ${i + 1}`}><input className="input" required maxLength={160} value={it.title} onChange={edit(i, 'title')} /></Field><Field label="Text"><input className="input" maxLength={160} value={it.text} onChange={edit(i, 'text')} /></Field>
          <button type="button" className="btn-icon text-red-700 disabled:opacity-30" disabled={items.length === 1} aria-label={`Remove step ${i + 1}`} onClick={() => setItems(items.filter((_, n) => n !== i))}><Trash2 size={16} /></button>
        </div>
      ))}
      <div className="flex justify-between"><button type="button" className="btn-plain" disabled={items.length >= 6} onClick={() => setItems([...items, { title: '', text: '' }])}><Plus size={16} />Add step</button><button className="btn-primary" disabled={busy}>Publish</button></div>
    </form>
  );
}
function Theme({ value, save, busy }) {
  const [theme, setTheme] = useState(value);
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(theme); }}>
      <Field label="Main color" hint="Used for buttons, links and charts. Text on it turns dark or light by itself."><span className="flex items-center gap-3"><input type="color" className="h-10 w-16 rounded border border-line bg-white p-1" value={theme.primary_color} onChange={(e) => setTheme({ ...theme, primary_color: e.target.value })} />{theme.primary_color}</span></Field>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-primary" checked={theme.rounded} onChange={(e) => setTheme({ ...theme, rounded: e.target.checked })} />Rounded corners</label>
      <div className="text-right"><button className="btn-primary" disabled={busy}>Publish</button></div>
    </form>
  );
}
const CUSTOM = { sections: ['Home page layout', Sections], theme: ['Colors and corners', Theme], steps: ['How it works', Steps] };

export default function Cms() {
  const cms = useCms();
  const [run, busy] = useAction();
  const [active, setActive] = useState('hero');
  if (!cms) return <Spinner />;
  const save = (body) => run({ path: `cms/${active}`, method: 'PUT', body: Object.fromEntries(Object.entries(body).map(([k, v]) => [k, v ?? ''])) }, 'Published. Open pages update by themselves.');
  const Editor = CUSTOM[active]?.[1];
  const names = [...Object.entries(CUSTOM), ...Object.entries(BLOCKS)].map(([key, [name]]) => [key, name]);
  return (
    <section className="space-y-5">
      <div className="flex justify-between items-center gap-3"><h1 className="text-2xl font-bold">Website content</h1><a href="/" target="_blank" rel="noreferrer" className="btn-plain">Open website<ExternalLink size={15} /></a></div>
      <div className="grid md:grid-cols-[220px_1fr] gap-5 items-start">
        <nav className="card p-2">{names.map(([key, name]) => <button key={key} aria-current={active === key} className={`block w-full text-left rounded-box px-3 py-2 text-sm font-semibold ${active === key ? 'bg-canvas' : 'text-muted hover:text-ink'}`} onClick={() => setActive(key)}>{name}</button>)}</nav>
        <div className="card p-5"><h2 className="font-bold text-lg mb-4">{names.find(([k]) => k === active)[1]}</h2>
          {Editor ? <Editor key={active} value={cms[active]} save={save} busy={busy} /> : <RecordForm key={active} fields={BLOCKS[active][1]} initial={cms[active]} busy={busy} submitText="Publish" onSubmit={save} />}
        </div>
      </div>
    </section>
  );
}
