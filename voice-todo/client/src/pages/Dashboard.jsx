import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { useRealtimeTasks } from '../hooks/useRealtimeTasks';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  createTask,
  updateTask,
  deleteTask,
  completeTask,
  reopenTask,
  countDueToday,
  getNavCounts
} from '../services/taskService';
import AppShell from '../components/AppShell';
import Toolbar from '../components/Toolbar';
import TodoList from '../components/TodoList';
import TaskModal from '../components/TaskModal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatRing from '../components/StatRing';
import LoadingState, { OfflineBanner } from '../components/LoadingState';
import { useNavigate } from 'react-router-dom';

const TITLES = { all: 'Dashboard', today: 'Today', upcoming: 'Upcoming', overdue: 'Overdue', completed: 'Completed' };

export default function Dashboard() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('due_date');
  const [searchInput, setSearchInput] = useState('');
  const searchTerm = useDebouncedValue(searchInput, 300);
  const { tasks, loading, error, isOffline, reload } = useRealtimeTasks({ userId: user?.id, filter, searchTerm, sortBy });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [taskPendingDelete, setTaskPendingDelete] = useState(null);

  const [todayCount, setTodayCount] = useState(0);
  const [todayDoneCount, setTodayDoneCount] = useState(0);
  const [navCounts, setNavCounts] = useState({});

  useEffect(() => {
    if (!user?.id) return;
    countDueToday(user.id).then(setTodayCount).catch(() => {});
    getNavCounts(user.id).then(setNavCounts).catch(() => {});
  }, [user?.id, tasks]);

  useEffect(() => {
    const done = tasks.filter((t) => t.due_date === new Date().toISOString().slice(0, 10) && t.status === 'completed').length;
    setTodayDoneCount(done);
  }, [tasks]);

  const searchInputRef = useRef(null);

  useEffect(() => {
    function onKeyDown(e) {
      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'n' && !isTyping) {
        e.preventDefault();
        handleNew();
      } else if (e.key === 'Escape') {
        setModalOpen(false);
        setAssistantOpen(false);
        setTaskPendingDelete(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleToggleComplete(task) {
    if (isOffline) return;
    if (task.status === 'completed') await reopenTask(task.id);
    else await completeTask(task.id);
  }

  function handleDelete(task) {
    if (isOffline) return;
    setTaskPendingDelete(task);
  }

  async function confirmDelete() {
    if (!taskPendingDelete) return;
    await deleteTask(taskPendingDelete.id);
    setTaskPendingDelete(null);
  }

  function handleEdit(task) {
    setEditingTask(task);
    setModalOpen(true);
  }

  function handleNew() {
    setEditingTask(null);
    setModalOpen(true);
  }

  async function handleQuickAdd(title) {
    if (isOffline) return;
    await createTask({ title, user_id: user.id, status: 'pending', priority: 'medium' });
  }

  async function handleFormSubmit(formValues) {
    if (editingTask) {
      await updateTask(editingTask.id, formValues);
    } else {
      await createTask({ ...formValues, user_id: user.id, status: 'pending' });
    }
    setModalOpen(false);
  }

  return (
    <AppShell
      pageTitle={TITLES[filter] || 'Dashboard'}
      activeFilter={filter}
      onFilterChange={setFilter}
      counts={navCounts}
      theme={theme}
      onToggleTheme={toggleTheme}
      onOpenSettings={() => navigate('/settings')}
      assistantOpen={assistantOpen}
      onOpenAssistant={() => setAssistantOpen(true)}
      onCloseAssistant={() => setAssistantOpen(false)}
      onTasksChanged={reload}
    >
      <OfflineBanner visible={isOffline} />

      <div className="content-header">
        <div>
          <h1 className="page-title">{TITLES[filter] || 'Dashboard'}</h1>
          <p className="page-subtitle">
            Good {timeOfDay()}! You have {todayCount} task{todayCount === 1 ? '' : 's'} due today.
          </p>
        </div>
        <StatRing done={todayDoneCount} total={todayDoneCount + todayCount} />
      </div>

      <Toolbar
        onAddTask={handleQuickAdd}
        onOpenFullForm={handleNew}
        searchTerm={searchInput}
        onSearchChange={setSearchInput}
        sortBy={sortBy}
        onSortChange={setSortBy}
        searchInputRef={searchInputRef}
      />

      {loading && <LoadingState />}
      {error && <p role="alert" className="form-error">{error}</p>}
      {!loading && !error && (
        <TodoList tasks={tasks} filter={filter} onToggleComplete={handleToggleComplete} onEdit={handleEdit} onDelete={handleDelete} />
      )}

      <TaskModal open={modalOpen} task={editingTask} onSubmit={handleFormSubmit} onClose={() => setModalOpen(false)} />
      <ConfirmDialog
        open={Boolean(taskPendingDelete)}
        title={taskPendingDelete ? `Delete "${taskPendingDelete.title}"?` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setTaskPendingDelete(null)}
      />
    </AppShell>
  );
}

function timeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'evening';
}
