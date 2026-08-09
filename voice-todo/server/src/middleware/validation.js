const VALID_STATUS = ['pending', 'in_progress', 'completed', 'cancelled'];
const VALID_PRIORITY = ['low', 'medium', 'high', 'urgent'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}(:\d{2})?$/;

export function validateTaskInput(body) {
  const errors = [];
  const clean = {};

  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) {
      errors.push('title must be a non-empty string');
    } else {
      clean.title = body.title.trim().slice(0, 200);
    }
  }

  if (body.description !== undefined) {
    clean.description = body.description ? String(body.description).slice(0, 2000) : null;
  }

  if (body.status !== undefined) {
    if (!VALID_STATUS.includes(body.status)) errors.push(`status must be one of ${VALID_STATUS.join(', ')}`);
    else clean.status = body.status;
  }

  if (body.priority !== undefined) {
    if (!VALID_PRIORITY.includes(body.priority)) errors.push(`priority must be one of ${VALID_PRIORITY.join(', ')}`);
    else clean.priority = body.priority;
  }

  if (body.category !== undefined) {
    clean.category = body.category ? String(body.category).slice(0, 60) : null;
  }

  if (body.due_date !== undefined) {
    if (body.due_date && !DATE_RE.test(body.due_date)) errors.push('due_date must be YYYY-MM-DD');
    else clean.due_date = body.due_date || null;
  }

  if (body.due_time !== undefined) {
    if (body.due_time && !TIME_RE.test(body.due_time)) errors.push('due_time must be HH:MM');
    else clean.due_time = body.due_time || null;
  }

  return { errors, clean };
}

/**
 * Validates the structured JSON returned by Gemini before it is allowed
 * anywhere near the database. Malformed or out-of-schema output is rejected.
 */
export function validateAiAction(output) {
  const VALID_ACTIONS = ['create_task', 'update_task', 'delete_task', 'complete_task', 'list_tasks', 'search_tasks'];

  if (!output || typeof output !== 'object') return { valid: false, reason: 'AI response was not an object.' };
  if (!VALID_ACTIONS.includes(output.action)) return { valid: false, reason: 'Unrecognized action.' };

  if (output.action === 'create_task') {
    if (!output.task?.title || typeof output.task.title !== 'string') {
      return { valid: false, reason: 'create_task requires a task.title.' };
    }
    const { errors } = validateTaskInput(output.task);
    if (errors.length) return { valid: false, reason: errors.join('; ') };
  }

  return { valid: true };
}
