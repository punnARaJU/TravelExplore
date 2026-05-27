const express = require('express');
const Journey = require('../models/Journey');
const { buildCrudRouter, asyncHandler, validateObjectId } = require('./crud');

const router = express.Router();

// Standard CRUD
router.use('/', buildCrudRouter(Journey));

// ── Extra: GET /stats – aggregated stats for the authenticated user ───────────
router.get(
  '/stats/summary',
  asyncHandler(async (req, res) => {
    const { created_by } = req.query;
    const match = created_by ? { created_by } : {};

    const stats = await Journey.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalBudget: { $sum: '$budget' },
        },
      },
    ]);

    res.json({ stats });
  }),
);

module.exports = { journeyRouter: router };
