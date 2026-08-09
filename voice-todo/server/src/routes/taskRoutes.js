import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getTasks, createTask, patchTask, removeTask } from '../controllers/taskController.js';

const router = Router();
router.use(requireAuth);

// Note: the frontend talks to Supabase directly for most CRUD (RLS-protected).
// These endpoints exist for cases where server-side logic is preferred/required,
// and are kept in parallel so either path works without a rewrite.
router.get('/', getTasks);
router.post('/', createTask);
router.patch('/:id', patchTask);
router.delete('/:id', removeTask);

export default router;
