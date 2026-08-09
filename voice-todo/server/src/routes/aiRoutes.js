import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { parseCommand, resolveCommand } from '../controllers/aiController.js';

const router = Router();
router.use(requireAuth);

router.post('/parse-command', parseCommand);
router.post('/resolve-command', resolveCommand);

export default router;
