import TaskForm from './TaskForm';

export default function TaskModal({ open, task, onSubmit, onClose }) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={task ? 'Edit task' : 'New task'} onClick={(e) => e.stopPropagation()}>
        <h2>{task ? 'Edit task' : 'New task'}</h2>
        <TaskForm initialTask={task} onSubmit={onSubmit} onCancel={onClose} />
      </div>
    </div>
  );
}
