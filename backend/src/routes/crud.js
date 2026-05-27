const mongoose = require('mongoose');

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    if (!mongoose.Types.ObjectId.isValid(req.params[paramName])) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: `${paramName} must be a valid MongoDB ObjectId` },
      });
    }
    return next();
  };
}

/**
 * Build standard CRUD routes for a model.
 * @param {import('mongoose').Model} Model
 * @param {object} opts
 * @param {string}   [opts.journeyParam]      – name of journey_id field in body/query filter (default 'journey_id')
 * @param {string[]} [opts.sortFields]         – fields allowed for ?sort=  (default ['createdAt'])
 * @param {Function} [opts.onBeforeCreate]     – hook: (req, body) => void | throw
 */
function buildCrudRouter(Model, opts = {}) {
  const express = require('express');
  const router = express.Router();
  const journeyParam = opts.journeyParam || 'journey_id';

  // LIST  GET /
  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const filter = {};
      if (req.query[journeyParam]) filter[journeyParam] = req.query[journeyParam];
      if (req.query.user_email) filter.user_email = req.query.user_email;
      if (req.query.photo_id) filter.photo_id = req.query.photo_id;
      if (req.query.item_id) filter.item_id = req.query.item_id;
      if (req.query.created_by) filter.created_by = req.query.created_by;

      const sort = {};
      const sortField = req.query.sort || 'createdAt';
      sort[sortField] = req.query.order === 'asc' ? 1 : -1;

      const limit = Math.min(Number(req.query.limit) || 100, 500);
      const skip = Number(req.query.skip) || 0;

      const [items, total] = await Promise.all([
        Model.find(filter).sort(sort).skip(skip).limit(limit).lean(),
        Model.countDocuments(filter),
      ]);

      res.json({ items, total, limit, skip });
    }),
  );

  // GET ONE  GET /:id
  router.get(
    '/:id',
    validateObjectId('id'),
    asyncHandler(async (req, res) => {
      const item = await Model.findById(req.params.id).lean();
      if (!item) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Document not found' } });
      return res.json(item);
    }),
  );

  // CREATE  POST /
  router.post(
    '/',
    asyncHandler(async (req, res) => {
      if (opts.onBeforeCreate) opts.onBeforeCreate(req, req.body);
      const item = await Model.create(req.body);
      res.status(201).json(item);
    }),
  );

  // UPDATE  PATCH /:id
  router.patch(
    '/:id',
    validateObjectId('id'),
    asyncHandler(async (req, res) => {
      const item = await Model.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      }).lean();
      if (!item) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Document not found' } });
      return res.json(item);
    }),
  );

  // DELETE  DELETE /:id
  router.delete(
    '/:id',
    validateObjectId('id'),
    asyncHandler(async (req, res) => {
      const item = await Model.findByIdAndDelete(req.params.id).lean();
      if (!item) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Document not found' } });
      return res.status(204).send();
    }),
  );

  return router;
}

module.exports = { asyncHandler, validateObjectId, buildCrudRouter };
