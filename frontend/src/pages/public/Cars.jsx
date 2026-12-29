import CarCard from '../../components/CarCard.jsx';
import { SearchBox } from '../../components/ListPage.jsx';
import { Empty, Field, Loaded, Pagination, Select } from '../../components/ui.jsx';
import { isoDay } from '../../lib/format.js';
import { useListState, useOptions } from '../../lib/hooks.js';
import { useGetQuery } from '../../store/api.js';

const SORTS = [['created_at:desc', 'Newest first'], ['daily_rate:asc', 'Lowest price'], ['daily_rate:desc', 'Highest price'], ['rating:desc', 'Best rated'], ['year:desc', 'Newest model']].map(([value, label]) => ({ value, label }));

export default function Cars() {
  const [state, set, clear] = useListState();
  // Search by date only when both dates are chosen
  const params = { ...state, limit: 12, ...(!(state.from && state.to) && { from: '', to: '' }) };
  const query = useGetQuery({ path: 'cars', params });
  const brands = useOptions('brands');
  const categories = useOptions('categories');
  const locations = useOptions('locations');
  const features = useOptions('features');
  const pick = (name, options, placeholder = 'Any') => <Select options={options} placeholder={placeholder} value={state[name] ?? ''} onChange={(e) => set({ [name]: e.target.value })} />;
  const dates = state.from && state.to ? `?from=${state.from}&to=${state.to}` : '';

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-5">Cars</h1>
      <div className="grid lg:grid-cols-[240px_1fr] gap-6 items-start">
        <details className="card p-4 lg:sticky lg:top-20" open={window.innerWidth >= 1024}>
          <summary className="font-bold">Filters</summary>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-3 mt-4">
            <Field label="Pick-up"><input type="date" className="input" min={isoDay()} value={state.from ?? ''} onChange={(e) => set({ from: e.target.value, ...(state.to && state.to < e.target.value && { to: e.target.value }) })} /></Field>
            <Field label="Return"><input type="date" className="input" min={state.from || isoDay()} value={state.to ?? ''} onChange={(e) => set({ to: e.target.value })} /></Field>
            <Field label="Office">{pick('locationId', locations)}</Field>
            <Field label="Type">{pick('categoryId', categories)}</Field>
            <Field label="Brand">{pick('brandId', brands)}</Field>
            <Field label="Gearbox">{pick('transmission', ['manual', 'automatic'])}</Field>
            <Field label="Fuel">{pick('fuelType', ['petrol', 'diesel', 'hybrid', 'electric'])}</Field>
            <Field label="Equipment">{pick('featureId', features)}</Field>
            <Field label="Lowest price"><input type="number" min="0" className="input" value={state.minPrice ?? ''} onChange={(e) => set({ minPrice: e.target.value })} /></Field>
            <Field label="Highest price"><input type="number" min="0" className="input" value={state.maxPrice ?? ''} onChange={(e) => set({ maxPrice: e.target.value })} /></Field>
            <Field label="Seats, at least"><input type="number" min="1" className="input" value={state.minSeats ?? ''} onChange={(e) => set({ minSeats: e.target.value })} /></Field>
            <button className="btn-plain self-end" onClick={clear}>Clear all</button>
          </div>
        </details>
        <div className="space-y-5">
          <div className="flex flex-wrap gap-3">
            <SearchBox value={state.q} onChange={(q) => set({ q })} placeholder="Search brand, model, color or city" />
            <div className="w-full sm:w-44"><Select aria-label="Sort by" options={SORTS} value={state.sort ? `${state.sort}:${state.order}` : 'created_at:desc'} onChange={(e) => { const [sort, order] = e.target.value.split(':'); set({ sort, order }); }} /></div>
          </div>
          <Loaded query={query}>
            {({ data, meta }) => (
              <>
                <p className="text-sm text-muted">{meta.total} {meta.total === 1 ? 'car' : 'cars'}{dates && ' free on your dates'}</p>
                {data.length === 0 ? <div className="card"><Empty title="No cars match">Remove a filter or try other dates.</Empty></div>
                  : <div className={`grid sm:grid-cols-2 xl:grid-cols-3 gap-5 ${query.isFetching ? 'opacity-60' : ''}`}>{data.map((c) => <CarCard key={c.id} car={c} search={dates} />)}</div>}
                <Pagination meta={meta} onPage={(page) => set({ page })} />
              </>
            )}
          </Loaded>
        </div>
      </div>
    </div>
  );
}
