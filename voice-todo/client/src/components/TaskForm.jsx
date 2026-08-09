import { useState } from 'react';

const emptyTask = {
  title: '',
  description: '',
  priority: 'medium',
  category: '',
  due_date: '',
  due_time: ''
};

export default function TaskForm({ initialTask, onSubmit, onCancel }) {
  const [form, setForm] = useState({ ...emptyTask, ...initialTask });
  const [error, setError] = useState('');

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Title is required.');
      return;
    }
    onSubmit({
      ...form,
      due_date: form.due_date || null,
      due_time: form.due_time || null,
      category: form.category || null,
      description: form.description || null
    });
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <label htmlFor="title">Title</label>
      <input id="title" required value={form.title} onChange={(e) => update('title', e.target.value)} autoFocus />

      <label htmlFor="description">Description</label>
      <textarea id="description" value={form.description || ''} onChange={(e) => update('description', e.target.value)} />

      <div className="form-row">
        <div>
          <label htmlFor="priority">Priority</label>
          <select id="priority" value={form.priority} onChange={(e) => update('priority', e.target.value)}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
        <div>
          <label htmlFor="category">Category</label>
          <input id="category" value={form.category || ''} onChange={(e) => update('category', e.target.value)} />
        </div>
      </div>

      <div className="form-row">
        <div>
          <label htmlFor="due_date">Due date</label>
          <input id="due_date" type="date" value={form.due_date || ''} onChange={(e) => update('due_date', e.target.value)} />
        </div>
        <div>
          <label htmlFor="due_time">Due time</label>
          <input id="due_time" type="time" value={form.due_time || ''} onChange={(e) => update('due_time', e.target.value)} />
        </div>
      </div>

      {error && <p role="alert" className="form-error">{error}</p>}

      <div className="form-actions">
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit">Save task</button>
      </div>
    </form>
  );
}
