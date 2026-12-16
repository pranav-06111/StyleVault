import { getPool } from '../config/db.js';
import { env } from '../config/env.js';
import {
  createClothing,
  deleteClothing,
  getClothingById,
  listClothing,
  updateClothing,
} from '../services/clothing.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function getServiceDeps(req) {
  return {
    pool: req.app?.locals?.dbPool || getPool(),
    config: req.app?.locals?.config || env,
    mediaService: req.app?.locals?.mediaService,
  };
}

export const createClothingHandler = asyncHandler(async (req, res) => {
  const item = await createClothing(
    {
      userId: req.user.id,
      metadata: req.body,
      file: req.file,
    },
    getServiceDeps(req)
  );

  return sendSuccess(res, 201, item);
});

export const listClothingHandler = asyncHandler(async (req, res) => {
  const { items, meta } = await listClothing(
    {
      userId: req.user.id,
      page: req.query.page,
      limit: req.query.limit,
      search: req.query.search,
      category: req.query.category,
      color: req.query.color,
      fit: req.query.fit,
      season: req.query.season,
      gender: req.query.gender,
      favourite: req.query.favourite,
      tag: req.query.tag,
      sort: req.query.sort,
    },
    getServiceDeps(req)
  );

  return sendSuccess(res, 200, items, meta);
});

export const getClothingByIdHandler = asyncHandler(async (req, res) => {
  const item = await getClothingById(
    {
      userId: req.user.id,
      itemId: req.params.id,
    },
    getServiceDeps(req)
  );

  return sendSuccess(res, 200, item);
});

export const updateClothingHandler = asyncHandler(async (req, res) => {
  if (Object.keys(req.body).length === 0 && !req.file) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'At least one updatable field or image is required.'
    );
  }

  const item = await updateClothing(
    {
      userId: req.user.id,
      itemId: req.params.id,
      updates: req.body,
      file: req.file,
    },
    getServiceDeps(req)
  );

  return sendSuccess(res, 200, item);
});

export const deleteClothingHandler = asyncHandler(async (req, res) => {
  const result = await deleteClothing(
    {
      userId: req.user.id,
      itemId: req.params.id,
    },
    getServiceDeps(req)
  );

  return sendSuccess(res, 200, result);
});
