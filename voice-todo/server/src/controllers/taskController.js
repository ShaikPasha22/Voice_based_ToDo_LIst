import * as taskService from '../services/taskService.js';
import { validateTaskInput } from '../middleware/validation.js';

export async function getTasks(req, res, next) {
  try {
    const { status, search } = req.query;
    const tasks = await taskService.listTasks(req.userId, { status, searchTerm: search });
    res.json({ tasks });
  } catch (err) {
    next(err);
  }
}

export async function createTask(req, res, next) {
  try {
    const { errors, clean } = validateTaskInput(req.body);
    if (!clean.title) errors.push('title is required');
    if (errors.length) return res.status(400).json({ message: errors.join('; ') });

    const task = await taskService.createTask(req.userId, clean);
    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
}

export async function patchTask(req, res, next) {
  try {
    const { errors, clean } = validateTaskInput(req.body);
    if (errors.length) return res.status(400).json({ message: errors.join('; ') });

    const task = await taskService.updateTask(req.userId, req.params.id, clean);
    res.json({ task });
  } catch (err) {
    next(err);
  }
}

export async function removeTask(req, res, next) {
  try {
    await taskService.deleteTask(req.userId, req.params.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}
