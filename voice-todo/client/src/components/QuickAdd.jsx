import { useState } from 'react';

export default function QuickAdd({ onAdd, onOpenFull }) {
  const [value, setValue] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const title = value.trim();
    if (!title) {
      onOpenFull();
      return;
    }
    onAdd(title);
    setValue('');
  }

  return (
    <form className="quick-add" onSubmit={handleSubmit}>
      <span className="quick-add-icon" aria-hidden="true">+</span>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Add a task and press Enter…"
        aria-label="Quick add task"
      />
      <button type="submit" className={`quick-add-submit ${value.trim() ? 'quick-add-submit-visible' : ''}`}>
        Add
      </button>
    </form>
  );
}
