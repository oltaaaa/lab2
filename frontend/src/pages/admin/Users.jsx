import CrudPage from '../../components/CrudPage.jsx';
import { Badge } from '../../components/ui.jsx';
import { date } from '../../lib/format.js';
import { useGetQuery } from '../../store/api.js';

export default function Users() {
  const { data } = useGetQuery({ path: 'roles' }); // needs roles.manage; the three system roles are the fallback
  const roles = (data?.data.map((r) => r.name) ?? ['Admin', 'Manager', 'User']).map((r) => ({ value: r, label: r }));
  const base = [{ name: 'first_name', label: 'First name', required: true }, { name: 'last_name', label: 'Last name', required: true }, { name: 'email', label: 'Email', type: 'email', required: true }, { name: 'phone', label: 'Phone' }];
  const role = { name: 'roles', label: 'Roles', type: 'multi', options: roles, default: ['User'] };
  return (
    <CrudPage title="Users" path="users" noun="user" placeholder="Search name, email or phone" deleteAction="Disable" deleteText="The person is signed out and cannot sign in. Their bookings stay. You can enable the account again by editing it."
      fields={[...base, { name: 'password', label: 'Password', type: 'password', required: true, wide: true, autoComplete: 'new-password', hint: 'At least 8 characters, with a letter and a number' }, role]}
      editFields={[...base, role, { name: 'is_active', label: 'Account is enabled', type: 'checkbox' }]}
      filters={[{ name: 'role', label: 'Role', options: roles }, { name: 'isActive', label: 'Account', options: [{ value: 'true', label: 'Enabled' }, { value: 'false', label: 'Disabled' }] }, { name: 'from', label: 'Joined from', type: 'date' }]}
      columns={[{ label: 'Name', sort: 'last_name', cell: (u) => <strong>{u.first_name} {u.last_name}</strong> }, { label: 'Email', sort: 'email', cell: (u) => u.email }, { label: 'Roles', cell: (u) => u.roles.join(', ') }, { label: 'Bookings', cell: (u) => u.bookings_count }, { label: 'Joined', sort: 'created_at', cell: (u) => date(u.created_at) }, { label: 'Account', cell: (u) => <Badge tone={u.is_active ? 'green' : 'red'}>{u.is_active ? 'Enabled' : 'Disabled'}</Badge> }]} />
  );
}
