import TodoItem from './TodoItem';

function groupTasks(tasks, filter) {
  // Only group into sections on the "all" view — filtered views (Today,
  // Upcoming, etc.) are already a single homogeneous group.
  if (filter !== 'all') {
    return [{ label: null, tasks }];
  }

  const today = new Date().toISOString().slice(0, 10);
  const open = tasks.filter((t) => t.status !== 'completed');
  const done = tasks.filter((t) => t.status === 'completed');

  const overdue = open.filter((t) => t.due_date && t.due_date < today);
  const dueToday = open.filter((t) => t.due_date === today);
  const upcoming = open.filter((t) => t.due_date && t.due_date > today);
  const noDate = open.filter((t) => !t.due_date);

  const groups = [
    { label: 'Overdue', tasks: overdue },
    { label: 'Today', tasks: dueToday },
    { label: 'Upcoming', tasks: upcoming },
    { label: 'No due date', tasks: noDate },
    { label: 'Completed', tasks: done }
  ];

  return groups.filter((g) => g.tasks.length > 0);
}

export default function TodoList({ tasks, filter, onToggleComplete, onEdit, onDelete }) {
  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon" aria-hidden="true">&#9998;</div>
        <p>Nothing here yet.</p>
        <p className="empty-state-hint">Type above, or tap the mic and say what you need to do.</p>
      </div>
    );
  }

  const groups = groupTasks(tasks, filter);

  return (
    <div className="todo-list">
      {groups.map((group) => (
        <section key={group.label || 'flat'}>
          {group.label && <h2 className="group-heading">{group.label}</h2>}
          <ul>
            {group.tasks.map((task) => (
              <TodoItem key={task.id} task={task} onToggleComplete={onToggleComplete} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
