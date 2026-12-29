import { Link } from 'react-router';
import CarCard from '../../components/CarCard.jsx';
import { Empty, Loaded } from '../../components/ui.jsx';
import { useGetQuery } from '../../store/api.js';

export default function Favorites() {
  const query = useGetQuery({ path: 'favorites' });
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-5">Favorites</h1>
      <Loaded query={query}>
        {({ data }) => (data.length ? <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{data.map((c) => <CarCard key={c.id} car={c} />)}</div>
          : <div className="card"><Empty title="No favorites yet">Press the heart on a car to keep it here.<br /><Link to="/cars" className="btn-primary mt-4">Browse cars</Link></Empty></div>)}
      </Loaded>
    </div>
  );
}
