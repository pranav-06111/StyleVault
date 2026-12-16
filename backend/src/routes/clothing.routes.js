import { Router } from 'express';
import {
  createClothingHandler,
  deleteClothingHandler,
  getClothingByIdHandler,
  listClothingHandler,
  updateClothingHandler,
} from '../controllers/clothing.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { dynamicUploadRateLimiter } from '../middleware/rateLimit.js';
import { uploadSingleImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  clothingIdParamSchema,
  createClothingSchema,
  listClothingSchema,
  updateClothingSchema,
} from '../validators/clothing.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listClothingSchema), listClothingHandler);

router.post(
  '/',
  dynamicUploadRateLimiter,
  uploadSingleImage({ fieldName: 'image', required: true }),
  validate(createClothingSchema),
  createClothingHandler
);

router.get('/:id', validate(clothingIdParamSchema), getClothingByIdHandler);

router.patch(
  '/:id',
  dynamicUploadRateLimiter,
  validate(clothingIdParamSchema),
  uploadSingleImage({ fieldName: 'image', required: false }),
  validate(updateClothingSchema),
  updateClothingHandler
);

router.delete('/:id', validate(clothingIdParamSchema), deleteClothingHandler);

export default router;
