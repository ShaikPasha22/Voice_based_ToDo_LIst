import QuickAdd from './QuickAdd';

const SORTS = [
  { id: 'due_date', label: 'Due date' },
  { id: 'priority', label: 'Priority' },
  { id: 'created_at', label: 'Newest' },
  { id: 'title', label: 'Title' }
];

export default function Toolbar({ onAddTask, onOpenFullForm, searchTerm, onSearchChange, sortBy, onSortChange, searchInputRef }) {
  return (
    <div className="toolbar">
      <QuickAdd onAdd={onAddTask} onOpenFull={onOpenFullForm} />
      <div className="toolbar-row">
        <input
          ref={searchInputRef}
          type="search"
          className="search-input"
          placeholder="Search… (/)"
          aria-label="Search tasks"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <select className="sort-select" aria-label="Sort tasks" value={sortBy} onChange={(e) => onSortChange(e.target.value)}>
          {SORTS.map((s) => (
            <option key={s.id} value={s.id}>Sort: {s.label}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
