import { NavLink, Navigate, useParams } from 'react-router';
import CrudPage from '../../components/CrudPage.jsx';
import { Badge } from '../../components/ui.jsx';
import { date } from '../../lib/format.js';
import { useMoney, useOptions } from '../../lib/hooks.js';

const name = { name: 'name', label: 'Name', required: true, wide: true };
const description = { name: 'description', label: 'Description', type: 'textarea', maxLength: 500 };
const price = { name: 'price_per_day', label: 'Price per day', type: 'number', min: 0, step: 0.01, required: true };
const col = (key, label, sort) => ({ label, sort: sort && key, cell: (r) => r[key] });

export default function Catalog() {
  const { name: tab } = useParams();
  const money = useMoney();
  const brands = useOptions('brands');
  const categories = useOptions('categories');
  const priced = { filters: [{ name: 'minPrice', label: 'Lowest price', type: 'number' }, { name: 'maxPrice', label: 'Highest price', type: 'number' }], columns: [col('name', 'Name', true), col('description', 'Description'), { label: 'Per day', sort: 'price_per_day', right: true, cell: (r) => money(r.price_per_day) }] };
  const TABS = {
    brands: { title: 'Brands', noun: 'brand', fields: [name, { name: 'country', label: 'Country', wide: true }], columns: [col('name', 'Name', true), col('country', 'Country', true)] },
    models: {
      title: 'Models', noun: 'model', filters: [{ name: 'brandId', label: 'Brand', options: brands }, { name: 'categoryId', label: 'Type', options: categories }],
      fields: [{ name: 'brand_id', label: 'Brand', type: 'select', options: brands, required: true }, { name: 'category_id', label: 'Type', type: 'select', options: categories, required: true }, name, { name: 'seats', label: 'Seats', type: 'number', min: 1, max: 60, required: true, default: 5 }, { name: 'doors', label: 'Doors', type: 'number', min: 1, max: 8, required: true, default: 5 }],
      columns: [col('brand', 'Brand', true), col('name', 'Model', true), col('category', 'Type', true), col('seats', 'Seats', true), col('doors', 'Doors')],
    },
    categories: { title: 'Types', noun: 'type', fields: [name, description], columns: [col('name', 'Name', true), col('description', 'Description')] },
    locations: { title: 'Offices', noun: 'office', fields: [name, { name: 'city', label: 'City', required: true }, { name: 'phone', label: 'Phone' }, { name: 'address', label: 'Address', required: true, wide: true }], columns: [col('name', 'Name', true), col('city', 'City', true), col('address', 'Address'), col('phone', 'Phone')] },
    features: { title: 'Equipment', noun: 'equipment', fields: [name], columns: [col('name', 'Name', true)] },
    extras: { title: 'Extras', noun: 'extra', fields: [name, description, price], ...priced },
    insurance: { title: 'Insurance plans', noun: 'plan', fields: [name, description, price], ...priced },
    promotions: {
      title: 'Promo codes', noun: 'promo code', filters: [{ name: 'isActive', label: 'Active', options: [{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }] }],
      fields: [{ name: 'code', label: 'Code', required: true, maxLength: 40 }, { name: 'discount_percent', label: 'Discount (%)', type: 'number', min: 0.01, max: 90, step: 0.01, required: true }, { name: 'valid_from', label: 'Valid from', type: 'date', required: true }, { name: 'valid_to', label: 'Valid until', type: 'date', required: true }, description, { name: 'is_active', label: 'Active', type: 'checkbox', default: true }],
      columns: [col('code', 'Code', true), { label: 'Discount', sort: 'discount_percent', cell: (r) => `${r.discount_percent}%` }, { label: 'Valid', sort: 'valid_to', cell: (r) => `${date(r.valid_from)} to ${date(r.valid_to)}` }, { label: 'Active', cell: (r) => <Badge tone={r.is_active ? 'green' : 'gray'}>{r.is_active ? 'Yes' : 'No'}</Badge> }],
    },
  };
  if (!Object.hasOwn(TABS, tab)) return <Navigate to="/admin/catalog/brands" replace />;
  return (
    <CrudPage key={tab} path={tab} {...TABS[tab]} header={(
      <nav className="flex gap-1 overflow-x-auto mb-5 border-b border-line" aria-label="Catalogs">
        {Object.entries(TABS).map(([key, t]) => <NavLink key={key} to={`/admin/catalog/${key}`} className={({ isActive }) => `px-3 py-2 text-sm font-semibold whitespace-nowrap border-b-2 ${isActive ? 'border-primary' : 'border-transparent text-muted'}`}>{t.title}</NavLink>)}
      </nav>
    )} />
  );
}
