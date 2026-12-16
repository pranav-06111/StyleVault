import { Router } from 'express';
import {
  createOutfitHandler,
  deleteOutfitHandler,
  getOutfitByIdHandler,
  listOutfitsHandler,
  updateOutfitHandler,
} from '../controllers/outfit.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createOutfitSchema,
  listOutfitsSchema,
  outfitIdParamSchema,
  updateOutfitSchema,
} from '../validators/outfit.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listOutfitsSchema), listOutfitsHandler);
router.post('/', validate(createOutfitSchema), createOutfitHandler);
router.get('/:id', validate(outfitIdParamSchema), getOutfitByIdHandler);
router.patch('/:id', validate(updateOutfitSchema), updateOutfitHandler);
router.delete('/:id', validate(outfitIdParamSchema), deleteOutfitHandler);

export default router;
