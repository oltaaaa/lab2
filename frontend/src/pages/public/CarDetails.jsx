import { Check } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import BookingForm from '../../components/BookingForm.jsx';
import { FavoriteButton } from '../../components/CarCard.jsx';
import CarImage from '../../components/CarImage.jsx';
import { Loaded, Stars } from '../../components/ui.jsx';
import { date, label } from '../../lib/format.js';
import { useGetQuery } from '../../store/api.js';

function Details({ car }) {
  const [photo, setPhoto] = useState(null);
  const { data: reviews } = useGetQuery({ path: `reviews/car/${car.id}` });
  const facts = { Type: car.category, Year: car.year, Seats: car.seats, Doors: car.doors, Gearbox: label(car.transmission), Fuel: label(car.fuel_type), Color: car.color, Mileage: `${car.mileage.toLocaleString('en-GB')} km` };
  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <Link to="/cars" className="text-sm font-semibold text-muted hover:text-ink">All cars</Link>
      <div className="grid lg:grid-cols-[1fr_360px] gap-8 mt-3 items-start">
        <div>
          <CarImage car={car} src={photo} className="aspect-[26/15] rounded-box border border-line" />
          {car.photos.length > 1 && <div className="flex gap-2 mt-2 overflow-x-auto">{car.photos.map((p) => <button key={p.id} onClick={() => setPhoto(p.url)}><img src={p.url} alt="" className="h-16 w-24 object-cover rounded-box border border-line" /></button>)}</div>}
          <div className="flex justify-between items-start gap-4 mt-6">
            <div>
              <h1 className="text-3xl font-bold">{car.brand} {car.model}</h1>
              <p className="text-muted mt-1">{car.location}, {car.city}</p>
              {car.rating && <p className="flex items-center gap-2 text-sm mt-2"><Stars value={car.rating} />{car.rating} from {car.reviews_count} {car.reviews_count === 1 ? 'review' : 'reviews'}</p>}
            </div>
            <FavoriteButton carId={car.id} />
          </div>
          <p className="mt-4 whitespace-pre-line max-w-prose">{car.description}</p>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 mt-6">{Object.entries(facts).map(([k, v]) => <div key={k} className="border-t border-line pt-2"><dt className="text-sm text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
          {car.features.length > 0 && <><h2 className="text-lg font-bold mt-8 mb-3">Equipment</h2><ul className="grid sm:grid-cols-2 gap-2">{car.features.map((f) => <li key={f.id} className="flex items-center gap-2"><Check size={16} className="text-primary" />{f.name}</li>)}</ul></>}
          <h2 className="text-lg font-bold mt-8 mb-3">Reviews</h2>
          {reviews?.data.length === 0 && <p className="text-muted">This car has no reviews yet.</p>}
          <ul className="space-y-3">{reviews?.data.map((r) => <li key={r.id} className="card p-4"><div className="flex justify-between text-sm"><span className="font-semibold">{r.customer}</span><span className="text-muted">{date(r.created_at)}</span></div><Stars value={r.rating} />{r.comment && <p className="mt-1">{r.comment}</p>}</li>)}</ul>
        </div>
        <div className="lg:sticky lg:top-20"><BookingForm key={car.id} car={car} /></div>
      </div>
    </div>
  );
}

export default function CarDetails() {
  const { id } = useParams();
  const query = useGetQuery({ path: `cars/${id}` });
  return <Loaded query={query}>{({ data }) => <Details key={data.id} car={data} />}</Loaded>;
}
