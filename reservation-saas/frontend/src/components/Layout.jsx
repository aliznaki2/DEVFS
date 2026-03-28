import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

// Page titles for each route
const PAGE_META = {
  '/dashboard':           { title: 'Dashboard',       subtitle: "Welcome back — here's what's happening." },
  '/calendar':            { title: 'Calendar',        subtitle: 'Organization-wide room occupancy.' },
  '/reservations':        { title: 'My Bookings',     subtitle: 'Your reservations at a glance.' },
  '/admin/rooms':         { title: 'Rooms',           subtitle: 'Manage meeting rooms.' },
  '/admin/users':         { title: 'Users',           subtitle: 'Manage team members and roles.' },
  '/admin/reservations':  { title: 'All Bookings',    subtitle: 'Manage every reservation in the system.' },
};

export default function Layout() {
  const { pathname } = useLocation();
  const meta = PAGE_META[pathname] || { title: 'SaaSReserve', subtitle: '' };

  return (
    <div className="shell">
      <Sidebar />
      <div className="main-wrap">
        <Header title={meta.title} subtitle={meta.subtitle} />
        <div className="page">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
