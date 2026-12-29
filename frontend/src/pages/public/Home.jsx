import { MapPin } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import CarCard from '../../components/CarCard.jsx';
import CarImage from '../../components/CarImage.jsx';
import { Field, Select, Spinner, Stars } from '../../components/ui.jsx';
import { isoDay } from '../../lib/format.js';
import { useCms, useOptions } from '../../lib/hooks.js';
import { useGetQuery } from '../../store/api.js';

const Section = ({ title, children }) => <section className="max-w-6xl mx-auto px-4 py-10">{title && <h2 className="text-2xl font-bold mb-5">{title}</h2>}{children}</section>;

function Featured() {
  const { data } = useGetQuery({ path: 'cars', params: { featured: true, limit: 6 } });
  if (!data?.data.length) return null;
  return <Section title="Popular cars"><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{data.data.map((c) => <CarCard key={c.id} car={c} />)}</div></Section>;
}
function Categories() {
  const { data } = useGetQuery({ path: 'categories', params: { limit: 100, sort: 'created_at' } });
  return (
    <Section title="Choose by type">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {data?.data.map((c) => (
          <Link key={c.id} to={`/cars?categoryId=${c.id}`} className="card overflow-hidden hover:border-primary">
            <CarImage car={{ category: c.name, model: c.name }} className="aspect-[26/15]" />
            <div className="p-3"><p className="font-bold">{c.name}</p><p className="text-sm text-muted">{c.description}</p></div>
          </Link>
        ))}
      </div>
    </Section>
  );
}
function Reviews() {
  const { data } = useGetQuery({ path: 'reviews/latest' });
  if (!data?.data.length) return null;
  return (
    <Section title="What customers say">
      <div className="grid md:grid-cols-3 gap-4">
        {data.data.filter((r) => r.comment).slice(0, 3).map((r) => (
          <figure key={r.id} className="card p-5"><Stars value={r.rating} /><blockquote className="my-3">{r.comment}</blockquote><figcaption className="text-sm text-muted">{r.customer}, {r.car}</figcaption></figure>
        ))}
      </div>
    </Section>
  );
}
function Locations() {
  const { data } = useGetQuery({ path: 'locations', params: { limit: 100 } });
  return (
    <Section title="Where to find us">
      <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {data?.data.map((l) => (
          <li key={l.id}><Link to={`/cars?locationId=${l.id}`} className="card block p-4 h-full hover:border-primary"><MapPin size={18} className="text-primary" /><p className="font-bold mt-2">{l.name}</p><p className="text-sm text-muted">{l.address}, {l.city}</p></Link></li>
        ))}
      </ul>
    </Section>
  );
}

/** The CMS decides which sections appear, in which order, and all their texts. */
const SECTIONS = {
  featured: Featured, categories: Categories, reviews: Reviews, locations: Locations,
  welcome: ({ cms }) => <Section><div className="max-w-2xl"><h2 className="text-2xl font-bold mb-2">{cms.welcome.title}</h2><p className="text-muted whitespace-pre-line">{cms.welcome.text}</p></div></Section>,
  steps: ({ cms }) => (
    <Section title={cms.steps.title}>
      <ol className="grid sm:grid-cols-3 gap-6">{cms.steps.items.map((s, i) => <li key={i} className="border-t-2 border-primary pt-3"><p className="font-bold">{i + 1}. {s.title}</p><p className="text-muted text-sm">{s.text}</p></li>)}</ol>
    </Section>
  ),
  cta: ({ cms }) => (
    <Section><div className="rounded-box bg-ink text-white p-8 flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-xl font-bold">{cms.cta.title}</h2><p className="text-white/75">{cms.cta.text}</p></div><Link to="/cars" className="btn bg-white text-ink">{cms.cta.button_text}</Link></div></Section>
  ),
};

export default function Home() {
  const cms = useCms();
  const navigate = useNavigate();
  const locations = useOptions('locations');
  const [form, setForm] = useState({ locationId: '', from: isoDay(1), to: isoDay(4) });
  if (!cms) return <Spinner />;
  const set = (k) => (e) => setForm((f) => { const next = { ...f, [k]: e.target.value }; if (next.to < next.from) next.to = next.from; return next; });
  const search = (e) => {
    e.preventDefault();
    navigate(`/cars?${new URLSearchParams(Object.entries(form).filter(([, v]) => v))}`);
  };

  return (
    <>
      <div className="bg-white border-b border-line">
        <div className="max-w-6xl mx-auto px-4 py-12 lg:py-16 grid lg:grid-cols-[1.1fr_1fr] gap-10 items-center">
          <div>
            <p className="font-semibold text-primary">{cms.hero.badge}</p>
            <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight mt-2">{cms.hero.title}</h1>
            <p className="text-muted text-lg mt-4 max-w-lg">{cms.hero.subtitle}</p>
          </div>
          <form onSubmit={search} className="card p-5 grid grid-cols-2 gap-4 shadow-sm">
            <Field label="Office" className="col-span-2"><Select options={locations} placeholder="All offices" value={form.locationId} onChange={set('locationId')} /></Field>
            <Field label="Pick-up"><input type="date" className="input" required min={isoDay()} value={form.from} onChange={set('from')} /></Field>
            <Field label="Return"><input type="date" className="input" required min={form.from} value={form.to} onChange={set('to')} /></Field>
            <button className="btn-primary col-span-2">{cms.hero.button_text}</button>
          </form>
        </div>
      </div>
      {cms.sections.order.filter((s) => s.visible).map(({ key }) => { const S = SECTIONS[key]; return <S key={key} cms={cms} />; })}
    </>
  );
}
