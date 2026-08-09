import Sidebar from './Sidebar';
import { MobileTopBar, BottomNav } from './MobileNav';
import AssistantPanel from './AssistantPanel';
import VoiceButton from './VoiceButton';

export default function AppShell({
  pageTitle,
  activeFilter,
  onFilterChange,
  counts,
  theme,
  onToggleTheme,
  onOpenSettings,
  assistantOpen,
  onOpenAssistant,
  onCloseAssistant,
  onTasksChanged,
  children
}) {
  return (
    <div className="app-shell">
      <Sidebar
        activeFilter={activeFilter}
        onFilterChange={onFilterChange}
        counts={counts}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onOpenSettings={onOpenSettings}
      />

      <div className="main-column">
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <MobileTopBar title={pageTitle} theme={theme} onToggleTheme={onToggleTheme} />
          <div className="content">{children}</div>
        </div>

        <AssistantPanel open={assistantOpen} onClose={onCloseAssistant} onTasksChanged={onTasksChanged} />
      </div>

      <BottomNav activeFilter={activeFilter} onFilterChange={onFilterChange} />
      <VoiceButton onPress={onOpenAssistant} listening={false} />
    </div>
  );
}
