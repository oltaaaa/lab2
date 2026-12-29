import { ImagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import CarImage from '../../components/CarImage.jsx';
import ListPage from '../../components/ListPage.jsx';
import RecordForm from '../../components/RecordForm.jsx';
import { Badge, Confirm, Dialog, Loaded } from '../../components/ui.jsx';
import { label } from '../../lib/format.js';
import { useAction, useMoney, useOptions } from '../../lib/hooks.js';
import { useGetQuery } from '../../store/api.js';

function CarForm({ car, onClose }) {
  const [run, busy] = useAction();
  const models = useOptions('models', (m) => `${m.brand} ${m.name}`);
  const locations = useOptions('locations');
  const features = useOptions('features');
  const fields = [
    { name: 'model_id', label: 'Model', type: 'select', options: models, required: true }, { name: 'location_id', label: 'Office', type: 'select', options: locations, required: true },
    { name: 'plate_number', label: 'Plate number', required: true, maxLength: 20 }, { name: 'vin', label: 'VIN', maxLength: 17, hint: '17 characters, optional' },
    { name: 'year', label: 'Year', type: 'number', min: 1980, max: 2100, required: true }, { name: 'color', label: 'Color', required: true },
    { name: 'mileage', label: 'Mileage (km)', type: 'number', min: 0, required: true, default: 0 }, { name: 'daily_rate', label: 'Price per day', type: 'number', min: 0.01, step: 0.01, required: true },
    { name: 'transmission', label: 'Gearbox', type: 'select', options: ['manual', 'automatic'], required: true }, { name: 'fuel_type', label: 'Fuel', type: 'select', options: ['petrol', 'diesel', 'hybrid', 'electric'], required: true },
    { name: 'status', label: 'Status', type: 'select', options: ['available', 'maintenance', 'retired'], required: true, default: 'available' }, { name: 'is_featured', label: 'Show on the home page', type: 'checkbox' },
    { name: 'description', label: 'Description', type: 'textarea', maxLength: 3000 }, { name: 'feature_ids', label: 'Equipment', type: 'multi', options: features },
  ];
  const save = async (body) => { if (await run(car ? { path: `cars/${car.id}`, method: 'PATCH', body } : { path: 'cars', body }, 'Car saved')) onClose(); };
  return <RecordForm fields={fields} busy={busy} onCancel={onClose} onSubmit={save} initial={car && { ...car, feature_ids: car.features.map((f) => f.id) }} />;
}
function EditCar({ id, onClose }) {
  const query = useGetQuery({ path: `cars/${id}` }, { refetchOnMountOrArgChange: true });
  return <Loaded query={query}>{({ data }) => (query.isFetching ? null : <CarForm car={data} onClose={onClose} />)}</Loaded>;
}
function Photos({ id }) {
  const query = useGetQuery({ path: `cars/${id}` });
  const [run, busy] = useAction();
  const upload = async (e) => { const body = new FormData(); body.append('file', e.target.files[0]); e.target.value = ''; await run({ path: `files/cars/${id}`, body }, 'Photo added'); };
  return (
    <Loaded query={query}>{({ data: car }) => (
      <>
        <div className="grid grid-cols-2 gap-3">{car.photos.map((p) => <div key={p.id} className="relative"><img src={p.url} alt="" className="aspect-video w-full object-cover rounded-box" /><button className="btn-icon bg-white absolute top-2 right-2 text-red-700" disabled={busy} aria-label="Delete photo" onClick={() => run({ path: `files/${p.id}`, method: 'DELETE' }, 'Photo deleted')}><Trash2 size={16} /></button></div>)}</div>
        {car.photos.length === 0 && <p className="text-sm text-muted">No photos yet, so the website shows a drawing.</p>}
        <label className="btn-primary mt-4 cursor-pointer"><ImagePlus size={16} />Add photo<input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={upload} /></label>
        <p className="text-xs text-muted mt-2">JPG, PNG or WebP, up to 5 MB. The first photo is the main one.</p>
      </>
    )}</Loaded>
  );
}

export default function Cars() {
  const money = useMoney();
  const [run, busy] = useAction();
  const [open, setOpen] = useState(null);
  const close = () => setOpen(null);
  const [brands, categories, locations] = [useOptions('brands'), useOptions('categories'), useOptions('locations')];
  return (
    <>
      <ListPage title="Cars" path="cars" params={{ all: true }} placeholder="Search brand, model, plate or city"
        action={<button className="btn-primary" onClick={() => setOpen({ type: 'new' })}><Plus size={16} />Add car</button>}
        filters={[{ name: 'status', label: 'Status', options: ['available', 'maintenance', 'retired'] }, { name: 'brandId', label: 'Brand', options: brands }, { name: 'categoryId', label: 'Type', options: categories }, { name: 'locationId', label: 'Office', options: locations }, { name: 'maxPrice', label: 'Highest price', type: 'number' }]}
        columns={[
          { label: 'Car', sort: 'brand', cell: (c) => <div className="flex items-center gap-3"><CarImage car={c} className="!w-20 shrink-0 aspect-[26/15] rounded" /><span><strong>{c.brand} {c.model}</strong><br /><span className="text-muted">{c.plate_number}</span></span></div> },
          { label: 'Year', sort: 'year', cell: (c) => c.year }, { label: 'Type', cell: (c) => c.category }, { label: 'Fuel', cell: (c) => label(c.fuel_type) }, { label: 'Office', cell: (c) => c.location },
          { label: 'Status', cell: (c) => <Badge status={c.status} /> }, { label: 'Per day', sort: 'daily_rate', right: true, cell: (c) => money(c.daily_rate) },
        ]}
        rowActions={(c) => <><button className="btn-icon" title="Photos" aria-label="Photos" onClick={() => setOpen({ type: 'photos', car: c })}><ImagePlus size={16} /></button><button className="btn-icon" title="Edit" aria-label="Edit car" onClick={() => setOpen({ type: 'edit', car: c })}><Pencil size={16} /></button>{c.status !== 'retired' && <button className="btn-icon text-red-700" title="Retire" aria-label="Retire car" onClick={() => setOpen({ type: 'retire', car: c })}><Trash2 size={16} /></button>}</>} />
      {open?.type === 'new' && <Dialog wide title="Add car" onClose={close}><CarForm onClose={close} /></Dialog>}
      {open?.type === 'edit' && <Dialog wide title="Edit car" onClose={close}><EditCar id={open.car.id} onClose={close} /></Dialog>}
      {open?.type === 'photos' && <Dialog title={`Photos of ${open.car.brand} ${open.car.model}`} onClose={close}><Photos id={open.car.id} /></Dialog>}
      {open?.type === 'retire' && <Confirm title="Retire this car?" text="It disappears from the website. Its bookings stay in the history, and you can make it available again later." action="Retire car" busy={busy} onClose={close} onConfirm={async () => { if (await run({ path: `cars/${open.car.id}`, method: 'DELETE' }, 'Car retired')) close(); }} />}
    </>
  );
}
