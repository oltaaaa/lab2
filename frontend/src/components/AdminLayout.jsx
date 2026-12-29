import { ArrowLeft, Banknote, CalendarDays, Car, ChartColumn, FileClock, LayoutDashboard, ListTree, Menu, MessageCircle, PanelsTopLeft, Settings, ShieldCheck, Star, ArrowLeftRight, Users, Wrench } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import NotificationBell from './NotificationBell.jsx';
import { Spinner } from './ui.jsx';

const NAV = [
  ['/admin', 'Dashboard', LayoutDashboard, 'dashboard.view'], ['/admin/bookings', 'Bookings', CalendarDays, 'bookings.manage'],
  ['/admin/payments', 'Payments', Banknote, 'payments.manage'], ['/admin/chat', 'Customer chat', MessageCircle, 'chat.support'],
  ['/admin/reviews', 'Reviews', Star, 'reviews.moderate'], ['/admin/cars', 'Cars', Car, 'cars.manage'],
  ['/admin/catalog/brands', 'Catalogs', ListTree, 'cars.manage'], ['/admin/maintenance', 'Maintenance', Wrench, 'maintenance.manage'],
  ['/admin/reports', 'Reports', ChartColumn, 'reports.view'], ['/admin/data', 'Import and export', ArrowLeftRight, 'data.transfer'],
  ['/admin/cms', 'Website content', PanelsTopLeft, 'cms.manage'], ['/admin/users', 'Users', Users, 'users.manage'],
  ['/admin/roles', 'Roles', ShieldCheck, 'roles.manage'], ['/admin/audit', 'Audit log', FileClock, 'audit.view'], ['/admin/settings', 'Settings', Settings, 'settings.manage'],
];

export default function AdminLayout() {
  const user = useSelector((s) => s.auth.user);
  const live = useSelector((s) => s.ui.live);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_1fr]">
      <aside className={`${open ? 'block' : 'hidden'} lg:block bg-white border-r border-line lg:sticky lg:top-0 lg:h-dvh overflow-y-auto`}>
        <Link to="/" className="flex items-center gap-2 h-16 px-5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} />Back to website</Link>
        <nav className="px-3 pb-6 space-y-0.5">
          {NAV.filter(([, , , p]) => user.permissions.includes(p)).map(([to, text, Icon]) => (
            <NavLink key={to} to={to} end={to === '/admin'} className={({ isActive }) =>
              `flex items-center gap-3 rounded-box px-3 h-10 text-sm font-semibold ${isActive || (text === 'Catalogs' && pathname.includes('/catalog/')) ? 'bg-primary text-on-primary' : 'text-muted hover:bg-canvas hover:text-ink'}`}>
              <Icon size={17} />{text}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="h-16 px-4 lg:px-8 flex items-center gap-3 bg-white border-b border-line sticky top-0 z-30">
          <button className="btn-icon lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu"><Menu /></button>
          <span className="flex items-center gap-2 text-sm text-muted"><span className={`size-2 rounded-full ${live ? 'bg-emerald-600' : 'bg-red-600'}`} />{live ? 'Live' : 'Reconnecting'}</span>
          <div className="ml-auto flex items-center gap-3"><NotificationBell /><Link to="/profile" className="text-sm font-semibold">{user.first_name}</Link></div>
        </header>
        <main className="p-4 lg:p-8"><Suspense fallback={<Spinner />}><Outlet /></Suspense></main>
      </div>
    </div>
  );
}
