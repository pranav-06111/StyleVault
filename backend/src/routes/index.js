import { Router } from 'express';
import authRoutes from './auth.routes.js';
import clothingRoutes from './clothing.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import healthRoutes from './health.routes.js';
import outfitRoutes from './outfit.routes.js';
import userRoutes from './user.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/clothing', clothingRoutes);
router.use('/outfits', outfitRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
