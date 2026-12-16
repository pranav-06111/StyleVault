import { getPool } from '../config/db.js';
import { env } from '../config/env.js';
import {
  createOutfit,
  deleteOutfit,
  getOutfitById,
  listOutfits,
  updateOutfit,
} from '../services/outfit.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function getServiceDeps(req) {
  return {
    pool: req.app?.locals?.dbPool || getPool(),
    config: req.app?.locals?.config || env,
    mediaService: req.app?.locals?.mediaService,
  };
}

export const createOutfitHandler = asyncHandler(async (req, res) => {
  const outfit = await createOutfit(
    {
      userId: req.user.id,
      payload: req.body,
    },
    getServiceDeps(req)
  );

  return sendSuccess(res, 201, outfit);
});

export const listOutfitsHandler = asyncHandler(async (req, res) => {
  const { outfits, meta } = await listOutfits(
    {
      userId: req.user.id,
      page: req.query.page,
      limit: req.query.limit,
      search: req.query.search,
      occasion: req.query.occasion,
      season: req.query.season,
      gender: req.query.gender,
      favourite: req.query.favourite,
      sort: req.query.sort,
    },
    getServiceDeps(req)
  );

  return sendSuccess(res, 200, outfits, meta);
});

export const getOutfitByIdHandler = asyncHandler(async (req, res) => {
  const outfit = await getOutfitById(
    {
      userId: req.user.id,
      outfitId: req.params.id,
    },
    getServiceDeps(req)
  );

  return sendSuccess(res, 200, outfit);
});

export const updateOutfitHandler = asyncHandler(async (req, res) => {
  const outfit = await updateOutfit(
    {
      userId: req.user.id,
      outfitId: req.params.id,
      payload: req.body,
    },
    getServiceDeps(req)
  );

  return sendSuccess(res, 200, outfit);
});

export const deleteOutfitHandler = asyncHandler(async (req, res) => {
  const result = await deleteOutfit(
    {
      userId: req.user.id,
      outfitId: req.params.id,
    },
    getServiceDeps(req)
  );

  return sendSuccess(res, 200, result);
});
