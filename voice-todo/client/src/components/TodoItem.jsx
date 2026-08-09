const PRIORITY_LABEL = { urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low' };

function formatDue(dueDate, dueTime) {
  if (!dueDate) return null;
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const label = dueDate === today ? 'Today' : dueDate === tomorrow ? 'Tomorrow' : dueDate;
  const time = dueTime ? ` \u00B7 ${dueTime.slice(0, 5)}` : '';
  return `${label}${time}`;
}

export default function TodoItem({ task, onToggleComplete, onEdit, onDelete }) {
  const isDone = task.status === 'completed';
  const due = formatDue(task.due_date, task.due_time);
  const priorityClass = ['urgent', 'high'].includes(task.priority) ? `todo-item-priority-${task.priority}` : '';

  return (
    <li className={`todo-item ${isDone ? 'todo-item-done' : ''} ${priorityClass}`}>
      <button
        className={`todo-checkbox ${isDone ? 'todo-checkbox-checked' : ''}`}
        role="checkbox"
        aria-checked={isDone}
        aria-label={isDone ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
        onClick={() => onToggleComplete(task)}
      >
        {isDone ? '\u2713' : ''}
      </button>

      <div
        className="todo-body"
        role="button"
        tabIndex={0}
        aria-label={`Edit "${task.title}"`}
        onClick={() => onEdit(task)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onEdit(task);
          }
        }}
      >
        <span className="todo-title">{task.title}</span>
        <div className="todo-meta">
          {due && <span className="todo-due">{due}</span>}
          {['urgent', 'high'].includes(task.priority) && (
            <span className={`todo-priority priority-${task.priority}`}>{PRIORITY_LABEL[task.priority]}</span>
          )}
          {task.category && <span className="todo-category">{task.category}</span>}
        </div>
      </div>

      <button className="todo-delete" aria-label={`Delete "${task.title}"`} onClick={() => onDelete(task)}>
        &#10005;
      </button>
    </li>
  );
}
