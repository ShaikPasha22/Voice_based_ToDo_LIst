import { supabase } from './supabase';

/**
 * Direct Supabase CRUD for tasks. RLS enforces that a user can only ever
 * read/write rows where user_id = auth.uid(), so no extra filtering is
 * required here for security — it's still included for clarity/perf.
 */

const SORTS = {
  due_date: [{ column: 'due_date', ascending: true, nullsFirst: false }, { column: 'created_at', ascending: false }],
  priority: [{ column: 'priority', ascending: false }, { column: 'due_date', ascending: true, nullsFirst: false }],
  created_at: [{ column: 'created_at', ascending: false }],
  title: [{ column: 'title', ascending: true }]
};

export async function fetchTasks({ userId, filter = 'all', searchTerm = '', sortBy = 'due_date' } = {}) {
  let query = supabase.from('tasks').select('*').eq('user_id', userId);
  query = applyFilter(query, filter);

  if (searchTerm) {
    query = query.ilike('title', `%${searchTerm}%`);
  }

  const sortSteps = SORTS[sortBy] || SORTS.due_date;
  for (const step of sortSteps) {
    query = query.order(step.column, { ascending: step.ascending, nullsFirst: step.nullsFirst });
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

function applyFilter(query, filter) {
  const today = new Date().toISOString().slice(0, 10);
  if (filter === 'today') return query.eq('due_date', today);
  if (filter === 'upcoming') return query.gt('due_date', today);
  if (filter === 'overdue') return query.lt('due_date', today).neq('status', 'completed');
  if (filter === 'completed') return query.eq('status', 'completed');
  return query;
}

/**
 * Client-side mirror of applyFilter, used to decide whether a realtime
 * INSERT/UPDATE event belongs in the currently-viewed list without a
 * round trip to the server.
 */
export function taskMatchesFilter(task, filter, searchTerm = '') {
  const today = new Date().toISOString().slice(0, 10);
  if (filter === 'today' && task.due_date !== today) return false;
  if (filter === 'upcoming' && !(task.due_date > today)) return false;
  if (filter === 'overdue' && !(task.due_date < today && task.status !== 'completed')) return false;
  if (filter === 'completed' && task.status !== 'completed') return false;
  if (searchTerm && !task.title.toLowerCase().includes(searchTerm.toLowerCase())) return false;
  return true;
}

/** In-memory equivalent of the SORTS used by fetchTasks, for resorting after a realtime patch. */
export function compareTasks(a, b, sortBy = 'due_date') {
  if (sortBy === 'priority') {
    const order = { urgent: 3, high: 2, medium: 1, low: 0 };
    if (order[b.priority] !== order[a.priority]) return order[b.priority] - order[a.priority];
    return (a.due_date || '9999').localeCompare(b.due_date || '9999');
  }
  if (sortBy === 'created_at') {
    return new Date(b.created_at) - new Date(a.created_at);
  }
  if (sortBy === 'title') {
    return a.title.localeCompare(b.title);
  }
  // default: due_date, nulls last, then newest-created first
  if (!a.due_date && !b.due_date) return new Date(b.created_at) - new Date(a.created_at);
  if (!a.due_date) return 1;
  if (!b.due_date) return -1;
  return a.due_date.localeCompare(b.due_date);
}

/** Lightweight count of tasks due today, independent of the active filter — used for the dashboard greeting. */
export async function countDueToday(userId) {
  const today = new Date().toISOString().slice(0, 10);
  const { count, error } = await supabase
    .from('tasks')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('due_date', today)
    .neq('status', 'completed');
  if (error) throw error;
  return count || 0;
}

/** Sidebar nav badge counts — one lightweight head-count query per view. */
export async function getNavCounts(userId) {
  const today = new Date().toISOString().slice(0, 10);
  const base = () => supabase.from('tasks').select('id', { count: 'exact', head: true }).eq('user_id', userId);

  const [all, todayC, upcoming, overdue, completed] = await Promise.all([
    base().neq('status', 'completed'),
    base().eq('due_date', today).neq('status', 'completed'),
    base().gt('due_date', today).neq('status', 'completed'),
    base().lt('due_date', today).neq('status', 'completed'),
    base().eq('status', 'completed')
  ]);

  const errors = [all, todayC, upcoming, overdue, completed].map((r) => r.error).filter(Boolean);
  if (errors.length) throw errors[0];

  return {
    all: all.count || 0,
    today: todayC.count || 0,
    upcoming: upcoming.count || 0,
    overdue: overdue.count || 0,
    completed: completed.count || 0
  };
}

export async function createTask(task) {
  const { data, error } = await supabase.from('tasks').insert(task).select().single();
  if (error) throw error;
  return data;
}

export async function updateTask(id, patch) {
  const { data, error } = await supabase.from('tasks').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteTask(id) {
  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) throw error;
}

export async function completeTask(id) {
  return updateTask(id, { status: 'completed' });
}

export async function reopenTask(id) {
  return updateTask(id, { status: 'pending' });
}
