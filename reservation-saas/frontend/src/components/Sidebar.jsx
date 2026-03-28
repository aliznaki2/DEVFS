import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, CalendarDays, Monitor, Users, ListChecks,
  ShieldCheck, LogOut, Calendar
} from 'lucide-react';

// Sidebar navigation — adapts based on user role
export default function Sidebar() {
  const nav  = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isAdmin = user.role === 'admin';

  const logout = () => { localStorage.clear(); nav('/login'); };

  const Link = ({ to, icon: Icon, label }) => (
    <NavLink to={to} className={({ isActive }) => `sb-link ${isActive ? 'active' : ''}`}>
      <Icon size={16} /> {label}
    </NavLink>
  );

  return (
    <aside className="sidebar">
      {/* Brand */}
      <div className="sb-brand">
        <Calendar size={20} color="var(--accent)" />
        <span>SaaSReserve</span>
        <div className="sb-brand-dot" style={{ marginLeft: 'auto' }} />
      </div>

      {/* Profile */}
      <div className="sb-profile">
        <div className="sb-avatar">{user.email?.[0]?.toUpperCase() || '?'}</div>
        <div>
          <div className="sb-name">{user.email}</div>
          <span className={`sb-role sb-role-${user.role}`}>{user.role}</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sb-nav">
        <div className="sb-section">General</div>
        <Link to="/dashboard"    icon={LayoutDashboard} label="Dashboard" />
        <Link to="/calendar"     icon={CalendarDays}    label="Calendar" />
        <Link to="/reservations" icon={ListChecks}      label="My Bookings" />

        {isAdmin && (
          <>
            <div className="sb-section">Admin</div>
            <Link to="/admin/rooms"        icon={Monitor}     label="Rooms" />
            <Link to="/admin/users"        icon={Users}       label="Users" />
            <Link to="/admin/reservations" icon={ShieldCheck} label="All Bookings" />
          </>
        )}
      </nav>

      {/* Logout */}
      <div className="sb-footer">
        <button className="sb-logout" onClick={logout}>
          <LogOut size={15} /> Sign Out
        </button>
      </div>
    </aside>
  );
}
