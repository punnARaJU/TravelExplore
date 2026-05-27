const express = require('express');

const { getDBStatus } = require('../db/mongoose');
const { authRouter } = require('./authRoutes');
const { userRouter } = require('./userRoutes');
const { journeyRouter } = require('./journeyRoutes');
const {
  travelerRouter,
  stoppingPointRouter,
  accommodationRouter,
  cabBookingRouter,
  expenseRouter,
  dailyActivityRouter,
  packingItemRouter,
  kanbanCardRouter,
  tripPhotoRouter,
  journeyMessageRouter,
  liveLocationRouter,
  itineraryProposalRouter,
  itemCommentRouter,
  photoCommentRouter,
  photoLikeRouter,
  stopVoteRouter,
  notificationRouter,
  notificationPreferenceRouter,
  userProfileRouter,
} = require('./entityRoutes');

const apiRouter = express.Router();

// ── Health & meta ─────────────────────────────────────────────────────────────
apiRouter.get('/test', (_req, res) => res.json({ message: 'Backend is working' }));

apiRouter.get('/v1', (_req, res) =>
  res.json({
    name: 'TravelExplore API',
    version: 'v1',
    database: getDBStatus(),
    modules: [
      'auth', 'users', 'journeys', 'travelers', 'stopping-points',
      'accommodation-bookings', 'cab-bookings', 'expenses', 'daily-activities',
      'packing-items', 'kanban-cards', 'trip-photos', 'journey-messages',
      'live-locations', 'itinerary-proposals', 'item-comments', 'photo-comments',
      'photo-likes', 'stop-votes', 'notifications', 'notification-preferences',
      'user-profiles',
    ],
  }),
);

// ── Auth & Users (existing) ───────────────────────────────────────────────────
apiRouter.use('/v1/auth', authRouter);
apiRouter.use('/v1/users', userRouter);

// ── Travel Entities ───────────────────────────────────────────────────────────
apiRouter.use('/v1/journeys', journeyRouter);
apiRouter.use('/v1/travelers', travelerRouter);
apiRouter.use('/v1/stopping-points', stoppingPointRouter);
apiRouter.use('/v1/accommodation-bookings', accommodationRouter);
apiRouter.use('/v1/cab-bookings', cabBookingRouter);
apiRouter.use('/v1/expenses', expenseRouter);
apiRouter.use('/v1/daily-activities', dailyActivityRouter);
apiRouter.use('/v1/packing-items', packingItemRouter);
apiRouter.use('/v1/kanban-cards', kanbanCardRouter);
apiRouter.use('/v1/trip-photos', tripPhotoRouter);
apiRouter.use('/v1/journey-messages', journeyMessageRouter);
apiRouter.use('/v1/live-locations', liveLocationRouter);
apiRouter.use('/v1/itinerary-proposals', itineraryProposalRouter);
apiRouter.use('/v1/item-comments', itemCommentRouter);
apiRouter.use('/v1/photo-comments', photoCommentRouter);
apiRouter.use('/v1/photo-likes', photoLikeRouter);
apiRouter.use('/v1/stop-votes', stopVoteRouter);
apiRouter.use('/v1/notifications', notificationRouter);
apiRouter.use('/v1/notification-preferences', notificationPreferenceRouter);
apiRouter.use('/v1/user-profiles', userProfileRouter);

module.exports = { apiRouter };
