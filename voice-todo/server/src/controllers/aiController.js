import * as ai from '../services/aiService.js';
import * as taskService from '../services/taskService.js';

/**
 * POST /api/ai/parse-command
 * Body: { text: string }
 *
 * The LLM only ever returns intent (structured JSON). This controller is
 * what actually touches the database, after validating and — for
 * ambiguous or destructive actions — getting explicit user confirmation.
 */
export async function parseCommand(req, res, next) {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ message: 'text is required.' });
    }

    const intent = await ai.interpretCommand(text);
    const result = await routeIntent(req.userId, intent);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/ai/resolve-command
 * Body: { pendingAction, chosenTaskId }
 * Called after the user picks a task from a clarification list, or
 * confirms a destructive action.
 */
export async function resolveCommand(req, res, next) {
  try {
    const { pendingAction, chosenTaskId } = req.body;
    if (!pendingAction?.action) {
      return res.status(400).json({ message: 'pendingAction is required.' });
    }

    const taskId = chosenTaskId || pendingAction.taskId;
    const result = await executeAction(req.userId, pendingAction.action, taskId, pendingAction.task);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function routeIntent(userId, intent) {
  const { action, task, target_title, query } = intent;

  if (action === 'create_task') {
    const created = await taskService.createTask(userId, task);
    return { type: 'action_result', action, task: created };
  }

  if (action === 'list_tasks' || action === 'search_tasks') {
    const tasks = await taskService.listTasks(userId, { searchTerm: query || undefined });
    const message = await ai.summarizeTasks(query || 'What are my tasks?', tasks);
    return { type: 'answer', message };
  }

  // update_task / delete_task / complete_task all need to resolve which task is meant
  if (!target_title) {
    return { type: 'answer', message: "I couldn't tell which task you meant. Try including its name." };
  }

  const matches = await taskService.findTasksByTitle(userId, target_title);

  if (matches.length === 0) {
    return { type: 'answer', message: `I couldn't find a task matching "${target_title}".` };
  }

  if (matches.length > 1) {
    return {
      type: 'clarification_needed',
      question: `Which task do you mean?`,
      options: matches.map((t) => ({ id: t.id, title: t.title })),
      pendingAction: { action, task }
    };
  }

  const only = matches[0];

  if (action === 'delete_task') {
    return {
      type: 'confirmation_needed',
      message: `Delete "${only.title}"?`,
      pendingAction: { action, taskId: only.id }
    };
  }

  const result = await executeAction(userId, action, only.id, task);
  return result;
}

async function executeAction(userId, action, taskId, task) {
  if (action === 'delete_task') {
    await taskService.deleteTask(userId, taskId);
    return { type: 'action_result', action, task: { id: taskId } };
  }
  if (action === 'complete_task') {
    const updated = await taskService.updateTask(userId, taskId, { status: 'completed' });
    return { type: 'action_result', action, task: updated };
  }
  if (action === 'update_task') {
    const updated = await taskService.updateTask(userId, taskId, task || {});
    return { type: 'action_result', action, task: updated };
  }
  throw Object.assign(new Error('Unsupported action for resolution.'), { status: 400 });
}
