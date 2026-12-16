import { Router } from 'express';
import { updateMyPassword } from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { changePasswordSchema } from '../validators/auth.validator.js';

const router = Router();

router.patch('/me/password', requireAuth, validate(changePasswordSchema), updateMyPassword);

export default router;
