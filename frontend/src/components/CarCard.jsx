import { Fuel, Heart, MapPin, Settings2, Star, Users } from 'lucide-react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router';
import { label } from '../lib/format.js';
import { useAction, useMoney } from '../lib/hooks.js';
import { useGetQuery } from '../store/api.js';
import CarImage from './CarImage.jsx';
import { Badge } from './ui.jsx';

export function FavoriteButton({ carId, className = '' }) {
  const user = useSelector((s) => s.auth.user);
  const navigate = useNavigate();
  const [run, busy] = useAction();
  const { data } = useGetQuery({ path: 'favorites' }, { skip: !user });
  const saved = Boolean(user && data?.data.some((c) => c.id === carId));
  const toggle = () => (user ? run({ path: `favorites/${carId}`, method: saved ? 'DELETE' : 'PUT' }) : navigate('/login'));
  return (
    <button className={`btn-icon bg-white border border-line ${className}`} disabled={busy} onClick={toggle} aria-pressed={saved} aria-label={saved ? 'Remove from favorites' : 'Add to favorites'}>
      <Heart size={17} className={saved ? 'text-red-600' : ''} fill={saved ? 'currentColor' : 'none'} />
    </button>
  );
}

export default function CarCard({ car, search = '' }) {
  const money = useMoney();
  return (
    <article className="card overflow-hidden relative flex flex-col">
      <FavoriteButton carId={car.id} className="absolute top-3 right-3 z-10" />
      <Link to={`/cars/${car.id}${search}`} className="flex flex-col flex-1 group">
        <CarImage car={car} className="aspect-[26/15]" />
        <div className="p-4 flex flex-col flex-1">
          <div className="flex justify-between gap-2">
            <h3 className="font-bold group-hover:text-primary">{car.brand} {car.model}</h3>
            {car.rating && <span className="flex items-center gap-1 text-sm"><Star size={14} className="text-amber-500" fill="currentColor" />{car.rating}</span>}
          </div>
          <p className="text-sm text-muted flex items-center gap-1 mt-0.5"><MapPin size={14} />{car.city}, {car.year}</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted my-4">
            <li className="flex items-center gap-1"><Users size={14} />{car.seats}</li>
            <li className="flex items-center gap-1"><Settings2 size={14} />{label(car.transmission)}</li>
            <li className="flex items-center gap-1"><Fuel size={14} />{label(car.fuel_type)}</li>
          </ul>
          <div className="mt-auto flex items-end justify-between">
            <p><span className="text-lg font-bold">{money(car.daily_rate)}</span><span className="text-sm text-muted"> a day</span></p>
            {car.status !== 'available' && <Badge status={car.status} />}
          </div>
        </div>
      </Link>
    </article>
  );
}
