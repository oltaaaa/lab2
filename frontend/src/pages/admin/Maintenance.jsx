import CrudPage from '../../components/CrudPage.jsx';
import { Badge } from '../../components/ui.jsx';
import { date, isoDay } from '../../lib/format.js';
import { useMoney } from '../../lib/hooks.js';
import { useGetQuery } from '../../store/api.js';

const STATUSES = ['scheduled', 'in_progress', 'completed'];
export default function Maintenance() {
  const money = useMoney();
  const { data } = useGetQuery({ path: 'cars', params: { limit: 100, sort: 'brand' } });
  const cars = (data?.data ?? []).map((c) => ({ value: c.id, label: `${c.brand} ${c.model}, ${c.plate_number}` }));
  const fields = [
    { name: 'type', label: 'Work', required: true, maxLength: 80 }, { name: 'scheduled_date', label: 'Date', type: 'date', required: true, default: isoDay() },
    { name: 'cost', label: 'Cost', type: 'number', min: 0, step: 0.01, required: true, default: 0 }, { name: 'status', label: 'Status', type: 'select', options: STATUSES, required: true, default: 'scheduled', hint: 'While in progress, the car cannot be booked' }, { name: 'description', label: 'Description', type: 'textarea', maxLength: 1000 },
  ];
  return (
    <CrudPage title="Maintenance" path="maintenance" noun="record" placeholder="Search work, car or plate" editFields={fields}
      fields={[{ name: 'car_id', label: 'Car', type: 'select', options: cars, required: true, wide: true }, ...fields]}
      filters={[{ name: 'status', label: 'Status', options: STATUSES }, { name: 'carId', label: 'Car', options: cars }, { name: 'from', label: 'From', type: 'date' }, { name: 'to', label: 'Until', type: 'date' }]}
      columns={[{ label: 'Date', sort: 'scheduled_date', cell: (m) => date(m.scheduled_date) }, { label: 'Car', cell: (m) => <>{m.car}<br /><span className="text-muted">{m.plate_number}</span></> }, { label: 'Work', cell: (m) => <>{m.type}<br /><span className="text-muted">{m.description}</span></> }, { label: 'Status', sort: 'status', cell: (m) => <Badge status={m.status} /> }, { label: 'Cost', sort: 'cost', right: true, cell: (m) => money(m.cost) }]} />
  );
}
