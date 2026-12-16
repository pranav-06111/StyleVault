import { Router } from 'express';
import { z } from 'zod';
import { getDashboardHandler } from '../controllers/dashboard.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const emptyDashboardQuerySchema = {
  query: z.object({}).strict(),
};

router.get('/', requireAuth, validate(emptyDashboardQuerySchema), getDashboardHandler);

export default router;
