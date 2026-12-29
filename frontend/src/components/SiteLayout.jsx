import { Menu, X } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useCms, useSettings } from '../lib/hooks.js';
import NotificationBell from './NotificationBell.jsx';
import { Spinner } from './ui.jsx';

const link = ({ isActive }) => `text-sm font-semibold px-1 py-2 border-b-2 ${isActive ? 'border-primary' : 'border-transparent text-muted hover:text-ink'}`;

export default function SiteLayout() {
  const { user, status } = useSelector((s) => s.auth);
  const { company_name: name, support_email: email } = useSettings();
  const cms = useCms();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  const links = [
    ['/cars', 'Cars'], ['/about', 'About'],
    ...(user ? [['/bookings', 'My bookings'], ['/favorites', 'Favorites'], ['/support', 'Support']] : []),
    ...(user?.permissions.includes('dashboard.view') ? [['/admin', 'Admin']] : []),
  ].map(([to, text]) => <NavLink key={to} to={to} className={link}>{text}</NavLink>);

  return (
    <div className="min-h-dvh flex flex-col">
      {cms?.announcement?.enabled && <p className="bg-ink text-white text-center text-sm px-4 py-2">{cms.announcement.text}</p>}
      <header className="bg-white border-b border-line sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center gap-6">
          <Link to="/" className="font-extrabold text-lg flex items-center gap-2"><img src="/icon.svg" alt="" className="size-7" />{name}</Link>
          <nav className="hidden md:flex gap-5 flex-1">{links}</nav>
          <div className="flex items-center gap-2 ml-auto">
            {user && <NotificationBell />}
            {user && (
              <Link to="/profile" className="size-9 rounded-full bg-primary text-on-primary font-bold text-sm flex items-center justify-center overflow-hidden" aria-label="My profile">
                {user.avatar ? <img src={user.avatar} alt="" className="size-full object-cover" /> : user.first_name[0] + user.last_name[0]}
              </Link>
            )}
            {status === 'guest' && <Link to="/login" className="btn-primary">Sign in</Link>}
            <button className="btn-icon md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">{open ? <X /> : <Menu />}</button>
          </div>
        </div>
        {open && <nav className="md:hidden border-t border-line px-4 py-3 flex flex-col items-start gap-1">{links}</nav>}
      </header>
      <main className="flex-1"><Suspense fallback={<Spinner />}><Outlet /></Suspense></main>
      <footer className="border-t border-line bg-white">
        <div className="max-w-6xl mx-auto px-4 py-8 flex flex-wrap justify-between gap-3 text-sm text-muted">
          <p>{cms?.footer?.text}</p>{email && <a href={`mailto:${email}`} className="font-semibold text-ink">{email}</a>}
        </div>
      </footer>
    </div>
  );
}
