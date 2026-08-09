import { useAuth } from '../hooks/useAuth';

const NAV_ITEMS = [
  { id: 'all', label: 'Dashboard', icon: '\u2317' },
  { id: 'today', label: 'Today', icon: '\u25C9' },
  { id: 'upcoming', label: 'Upcoming', icon: '\u2192' },
  { id: 'overdue', label: 'Overdue', icon: '!' },
  { id: 'completed', label: 'Completed', icon: '\u2713' }
];

export default function Sidebar({ activeFilter, onFilterChange, counts, theme, onToggleTheme, onOpenSettings }) {
  const { user, signOut } = useAuth();
  const initial = (user?.user_metadata?.name || user?.email || '?').charAt(0).toUpperCase();

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-mark">V</div>
        <span className="sidebar-brand-name">Voice Todo</span>
      </div>

      <nav className="sidebar-nav" aria-label="Task views">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${activeFilter === item.id ? 'nav-item-active' : ''}`}
            onClick={() => onFilterChange(item.id)}
            aria-current={activeFilter === item.id ? 'page' : undefined}
          >
            <span className="nav-icon" aria-hidden="true">{item.icon}</span>
            {item.label}
            {counts?.[item.id] > 0 && <span className="nav-count">{counts[item.id]}</span>}
          </button>
        ))}
      </nav>

      <div className="sidebar-divider" />

      <button className="nav-item" onClick={onOpenSettings}>
        <span className="nav-icon" aria-hidden="true">&#9881;</span>
        Settings
      </button>

      <div className="sidebar-footer">
        <button className="theme-toggle" onClick={onToggleTheme}>
          <span className="nav-icon" aria-hidden="true">{theme === 'dark' ? '\u2600' : '\u263D'}</span>
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
        <div className="sidebar-user">
          <div className="user-avatar">{initial}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.user_metadata?.name || user?.email}</div>
            <button className="sidebar-user-logout" onClick={signOut}>Log out</button>
          </div>
        </div>
      </div>
    </aside>
  );
}
