const express = require('express');
const { buildCrudRouter, asyncHandler, validateObjectId } = require('./crud');

const Traveler = require('../models/Traveler');
const StoppingPoint = require('../models/StoppingPoint');
const AccommodationBooking = require('../models/AccommodationBooking');
const CabBooking = require('../models/CabBooking');
const Expense = require('../models/Expense');
const DailyActivity = require('../models/DailyActivity');
const PackingItem = require('../models/PackingItem');
const {
  KanbanCard,
  TripPhoto,
  JourneyMessage,
  LiveLocation,
  ItineraryProposal,
  ItemComment,
  PhotoComment,
  PhotoLike,
  StopVote,
  Notification,
  NotificationPreference,
  UserProfile,
} = require('../models/index');

// ── Travelers ────────────────────────────────────────────────────────────────
const travelerRouter = buildCrudRouter(Traveler);

// ── Stopping Points ──────────────────────────────────────────────────────────
const stoppingPointRouter = buildCrudRouter(StoppingPoint);

// ── Accommodation Bookings ───────────────────────────────────────────────────
const accommodationRouter = buildCrudRouter(AccommodationBooking);

// ── Cab Bookings ─────────────────────────────────────────────────────────────
const cabBookingRouter = buildCrudRouter(CabBooking);

// ── Expenses ─────────────────────────────────────────────────────────────────
const expenseRouter = express.Router();
expenseRouter.use('/', buildCrudRouter(Expense));

// Summary by journey
expenseRouter.get(
  '/summary/:journey_id',
  (req, res, next) => {
    const mongoose = require('mongoose');
    if (!mongoose.Types.ObjectId.isValid(req.params.journey_id)) {
      return res.status(400).json({ error: { code: 'INVALID_ID', message: 'Invalid journey_id' } });
    }
    return next();
  },
  asyncHandler(async (req, res) => {
    const summary = await Expense.aggregate([
      { $match: { journey_id: require('mongoose').Types.ObjectId.createFromHexString(req.params.journey_id) } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);
    res.json({ summary });
  }),
);

// ── Daily Activities ─────────────────────────────────────────────────────────
const dailyActivityRouter = buildCrudRouter(DailyActivity);

// ── Packing Items ─────────────────────────────────────────────────────────────
const packingItemRouter = buildCrudRouter(PackingItem);

// ── Kanban Cards ─────────────────────────────────────────────────────────────
const kanbanCardRouter = buildCrudRouter(KanbanCard);

// ── Trip Photos ───────────────────────────────────────────────────────────────
const tripPhotoRouter = buildCrudRouter(TripPhoto);

// ── Journey Messages ──────────────────────────────────────────────────────────
const journeyMessageRouter = buildCrudRouter(JourneyMessage);

// ── Live Locations ────────────────────────────────────────────────────────────
const liveLocationRouter = buildCrudRouter(LiveLocation);

// ── Itinerary Proposals ───────────────────────────────────────────────────────
const itineraryProposalRouter = express.Router();
itineraryProposalRouter.use('/', buildCrudRouter(ItineraryProposal));

// Vote on a proposal
itineraryProposalRouter.post(
  '/:id/vote',
  validateObjectId('id'),
  asyncHandler(async (req, res) => {
    const { vote, voter_email } = req.body;
    if (!['for', 'against'].includes(vote)) {
      return res.status(400).json({ error: { code: 'INVALID_VOTE', message: 'vote must be "for" or "against"' } });
    }
    if (!voter_email) {
      return res.status(400).json({ error: { code: 'VOTER_REQUIRED', message: 'voter_email is required' } });
    }

    const proposal = await ItineraryProposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Proposal not found' } });

    const voterList = proposal.voter_emails ? proposal.voter_emails.split(',').map((e) => e.trim()) : [];
    if (voterList.includes(voter_email)) {
      return res.status(409).json({ error: { code: 'ALREADY_VOTED', message: 'This user has already voted' } });
    }

    if (vote === 'for') proposal.votes_for += 1;
    else proposal.votes_against += 1;
    proposal.voter_emails = [...voterList, voter_email].join(',');

    await proposal.save();
    return res.json(proposal);
  }),
);

// ── Item Comments ─────────────────────────────────────────────────────────────
const itemCommentRouter = buildCrudRouter(ItemComment);

// ── Photo Comments ────────────────────────────────────────────────────────────
const photoCommentRouter = buildCrudRouter(PhotoComment);

// ── Photo Likes ───────────────────────────────────────────────────────────────
const photoLikeRouter = express.Router();
photoLikeRouter.use('/', buildCrudRouter(PhotoLike));

// Toggle like (upsert)
photoLikeRouter.post(
  '/toggle',
  asyncHandler(async (req, res) => {
    const { photo_id, user_email, user_name } = req.body;
    if (!photo_id || !user_email) {
      return res.status(400).json({ error: { code: 'FIELDS_REQUIRED', message: 'photo_id and user_email are required' } });
    }
    const existing = await PhotoLike.findOne({ photo_id, user_email });
    if (existing) {
      await PhotoLike.findByIdAndDelete(existing._id);
      return res.json({ liked: false });
    }
    const like = await PhotoLike.create({ photo_id, user_email, user_name });
    return res.status(201).json({ liked: true, like });
  }),
);

// ── Stop Votes ────────────────────────────────────────────────────────────────
const stopVoteRouter = buildCrudRouter(StopVote);

// ── Notifications ─────────────────────────────────────────────────────────────
const notificationRouter = express.Router();
notificationRouter.use('/', buildCrudRouter(Notification));

// Mark all as read for a user
notificationRouter.patch(
  '/mark-read',
  asyncHandler(async (req, res) => {
    const { user_email } = req.body;
    if (!user_email) {
      return res.status(400).json({ error: { code: 'FIELD_REQUIRED', message: 'user_email is required' } });
    }
    const result = await Notification.updateMany({ user_email, read: false }, { read: true });
    return res.json({ modifiedCount: result.modifiedCount });
  }),
);

// ── Notification Preferences ──────────────────────────────────────────────────
const notificationPreferenceRouter = buildCrudRouter(NotificationPreference);

// ── User Profiles ─────────────────────────────────────────────────────────────
const userProfileRouter = express.Router();
userProfileRouter.use('/', buildCrudRouter(UserProfile));

// Get profile by user_id
userProfileRouter.get(
  '/user/:user_id',
  asyncHandler(async (req, res) => {
    const profile = await UserProfile.findOne({ user_id: req.params.user_id }).lean();
    if (!profile) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Profile not found' } });
    return res.json(profile);
  }),
);

// Upsert profile
userProfileRouter.put(
  '/user/:user_id',
  asyncHandler(async (req, res) => {
    const profile = await UserProfile.findOneAndUpdate(
      { user_id: req.params.user_id },
      { ...req.body, user_id: req.params.user_id },
      { upsert: true, new: true, runValidators: true },
    ).lean();
    return res.json(profile);
  }),
);

module.exports = {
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
};
