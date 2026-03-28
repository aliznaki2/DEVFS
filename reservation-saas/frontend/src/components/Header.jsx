import { useNavigate } from 'react-router-dom';
import { Bell, LogOut, Settings } from 'lucide-react';

// Sticky header bar at the top of the main content area
export default function Header({ title, subtitle }) {
  const nav  = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const logout = () => { localStorage.clear(); nav('/login'); };

  return (
    <header className="header">
      <div className="header-left">
        <span className="header-title">{title}</span>
        {subtitle && <span className="header-sub">{subtitle}</span>}
      </div>
      <div className="header-right">
        <span style={{ fontSize: '.82rem', color: 'var(--muted)' }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </span>
        <div style={{ width: 1, height: 20, background: 'var(--border)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem' }}>
          <div className="sb-avatar" style={{ width: 32, height: 32, fontSize: '.8rem' }}>
            {user.email?.[0]?.toUpperCase() || '?'}
          </div>
          <span style={{ fontSize: '.82rem', fontWeight: 600, color: 'var(--text-2)', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {user.email}
          </span>
        </div>
        <button className="btn btn-ghost btn-icon" title="Logout" onClick={logout}>
          <LogOut size={15} />
        </button>
      </div>
    </header>
  );
}
