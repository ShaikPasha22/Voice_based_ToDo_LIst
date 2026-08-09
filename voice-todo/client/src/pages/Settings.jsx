import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import AppShell from '../components/AppShell';

export default function Settings() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  return (
    <AppShell
      pageTitle="Settings"
      activeFilter="settings"
      onFilterChange={(id) => navigate(id === 'settings' ? '/settings' : '/')}
      counts={{}}
      theme={theme}
      onToggleTheme={toggleTheme}
      onOpenSettings={() => {}}
      assistantOpen={false}
      onOpenAssistant={() => navigate('/')}
      onCloseAssistant={() => {}}
      onTasksChanged={() => {}}
    >
      <div className="content-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Signed in as {user?.email}</p>
        </div>
      </div>

      <div className="toolbar">
        <button className="nav-item" style={{ background: 'var(--surface)', border: '1px solid var(--line)' }} onClick={toggleTheme}>
          <span className="nav-icon" aria-hidden="true">{theme === 'dark' ? '\u2600' : '\u263D'}</span>
          Switch to {theme === 'dark' ? 'light' : 'dark'} mode
        </button>
      </div>

      <p className="empty-state-hint">More preferences (notification reminders, default priority, voice language) land in a later phase.</p>
    </AppShell>
  );
}
