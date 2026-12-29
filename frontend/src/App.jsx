import { lazy, Suspense, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { Spinner, Toasts } from './components/ui.jsx';
import SiteLayout from './components/SiteLayout.jsx';
import { useCms, useSettings } from './lib/hooks.js';
import { useRealtime } from './lib/useRealtime.js';
import { restoreSession } from './store/http.js';

// Route-based code splitting: each page is downloaded only when it is opened
const Home = lazy(() => import('./pages/public/Home.jsx'));
const Cars = lazy(() => import('./pages/public/Cars.jsx'));
const CarDetails = lazy(() => import('./pages/public/CarDetails.jsx'));
const About = lazy(() => import('./pages/public/About.jsx'));
const Login = lazy(() => import('./pages/public/Login.jsx'));
const Register = lazy(() => import('./pages/public/Register.jsx'));
const MyBookings = lazy(() => import('./pages/account/MyBookings.jsx'));
const Favorites = lazy(() => import('./pages/account/Favorites.jsx'));
const Profile = lazy(() => import('./pages/account/Profile.jsx'));
const Support = lazy(() => import('./pages/account/Support.jsx'));
const AdminLayout = lazy(() => import('./components/AdminLayout.jsx'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const AdminBookings = lazy(() => import('./pages/admin/Bookings.jsx'));
const AdminCars = lazy(() => import('./pages/admin/Cars.jsx'));
const Catalog = lazy(() => import('./pages/admin/Catalog.jsx'));
const Payments = lazy(() => import('./pages/admin/Payments.jsx'));
const Maintenance = lazy(() => import('./pages/admin/Maintenance.jsx'));
const Reviews = lazy(() => import('./pages/admin/Reviews.jsx'));
const Inbox = lazy(() => import('./pages/admin/Inbox.jsx'));
const Reports = lazy(() => import('./pages/admin/Reports.jsx'));
const DataTransfer = lazy(() => import('./pages/admin/DataTransfer.jsx'));
const Cms = lazy(() => import('./pages/admin/Cms.jsx'));
const Users = lazy(() => import('./pages/admin/Users.jsx'));
const Roles = lazy(() => import('./pages/admin/Roles.jsx'));
const Audit = lazy(() => import('./pages/admin/Audit.jsx'));
const Settings = lazy(() => import('./pages/admin/Settings.jsx'));

function Guard({ permission }) {
  const { status, user } = useSelector((s) => s.auth);
  const location = useLocation();
  if (status === 'loading') return <Spinner />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  if (permission && !user.permissions.includes(permission)) return <Navigate to="/" replace />;
  return <Outlet />;
}

/** Colors and corners chosen in the CMS. */
function useTheme() {
  const theme = useCms()?.theme;
  const { company_name: name } = useSettings();
  useEffect(() => {
    if (!theme) return;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(theme.primary_color.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const root = document.documentElement.style;
    root.setProperty('--primary', theme.primary_color);
    root.setProperty('--on-primary', light > 0.18 ? '#17211f' : '#ffffff'); // keep button text readable
    root.setProperty('--box-radius', theme.rounded ? '12px' : '3px');
  }, [theme]);
  useEffect(() => { document.title = `${name} car rental`; }, [name]);
}

const page = (path, permission, element) => <Route key={path} element={<Guard permission={permission} />}><Route path={path} element={element} /></Route>;

export default function App() {
  useEffect(() => { restoreSession(); }, []);
  useRealtime();
  useTheme();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <>
      <Suspense fallback={<Spinner />}>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<Home />} />
            <Route path="cars" element={<Cars />} />
            <Route path="cars/:id" element={<CarDetails />} />
            <Route path="about" element={<About />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route element={<Guard />}>
              <Route path="bookings" element={<MyBookings />} />
              <Route path="favorites" element={<Favorites />} />
              <Route path="profile" element={<Profile />} />
              <Route path="support" element={<Support />} />
            </Route>
            <Route path="*" element={<div className="py-24 text-center"><h1 className="text-2xl font-bold">Page not found</h1></div>} />
          </Route>
          <Route path="admin" element={<Guard permission="dashboard.view" />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              {page('bookings', 'bookings.manage', <AdminBookings />)}
              {page('cars', 'cars.manage', <AdminCars />)}
              {page('catalog/:name', 'cars.manage', <Catalog />)}
              {page('payments', 'payments.manage', <Payments />)}
              {page('maintenance', 'maintenance.manage', <Maintenance />)}
              {page('reviews', 'reviews.moderate', <Reviews />)}
              {page('chat', 'chat.support', <Inbox />)}
              {page('reports', 'reports.view', <Reports />)}
              {page('data', 'data.transfer', <DataTransfer />)}
              {page('cms', 'cms.manage', <Cms />)}
              {page('users', 'users.manage', <Users />)}
              {page('roles', 'roles.manage', <Roles />)}
              {page('audit', 'audit.view', <Audit />)}
              {page('settings', 'settings.manage', <Settings />)}
            </Route>
          </Route>
        </Routes>
      </Suspense>
      <Toasts />
    </>
  );
}
