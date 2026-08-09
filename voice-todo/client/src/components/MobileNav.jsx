const TABS = [
  { id: 'all', label: 'Home', icon: '\u2317' },
  { id: 'today', label: 'Today', icon: '\u25C9' },
  { id: 'upcoming', label: 'Upcoming', icon: '\u2192' },
  { id: 'completed', label: 'Done', icon: '\u2713' }
];

export function MobileTopBar({ title, theme, onToggleTheme }) {
  return (
    <header className="mobile-topbar">
      <div className="sidebar-brand" style={{ padding: 0 }}>
        <div className="sidebar-brand-mark" style={{ width: 28, height: 28, fontSize: '0.85rem' }}>V</div>
        <span className="sidebar-brand-name" style={{ fontSize: '0.95rem' }}>{title}</span>
      </div>
      <button className="theme-toggle" style={{ width: 'auto', padding: '6px 10px' }} onClick={onToggleTheme} aria-label="Toggle theme">
        {theme === 'dark' ? '\u2600' : '\u263D'}
      </button>
    </header>
  );
}

export function BottomNav({ activeFilter, onFilterChange }) {
  return (
    <nav className="bottom-nav" aria-label="Task views">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          className={`bottom-nav-item ${activeFilter === tab.id ? 'bottom-nav-item-active' : ''}`}
          onClick={() => onFilterChange(tab.id)}
          aria-current={activeFilter === tab.id ? 'page' : undefined}
        >
          <span className="bottom-nav-icon" aria-hidden="true">{tab.icon}</span>
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
