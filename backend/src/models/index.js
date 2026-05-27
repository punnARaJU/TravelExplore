const mongoose = require('mongoose');

// ─── KanbanCard ────────────────────────────────────────────────────────────────
const kanbanCardSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String },
    status: { type: String, enum: ['todo', 'in_progress', 'done'], default: 'todo', required: true },
    assigned_to_traveler_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Traveler' },
    assigned_to_name: { type: String },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    due_date: { type: Date },
    order: { type: Number, default: 0 },
    created_by: { type: String },
  },
  { timestamps: true },
);
kanbanCardSchema.index({ journey_id: 1, status: 1 });

// ─── TripPhoto ────────────────────────────────────────────────────────────────
const tripPhotoSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    photo_url: { type: String, required: true },
    caption: { type: String },
    linked_stop_id: { type: mongoose.Schema.Types.ObjectId, ref: 'StoppingPoint' },
    linked_accommodation_id: { type: mongoose.Schema.Types.ObjectId, ref: 'AccommodationBooking' },
    taken_date: { type: Date },
    uploader_email: { type: String },
    uploader_name: { type: String },
    auto_tagged_location: { type: String },
    description: { type: String, maxlength: 1000 },
    created_by: { type: String },
  },
  { timestamps: true },
);
tripPhotoSchema.index({ journey_id: 1 });

// ─── JourneyMessage ───────────────────────────────────────────────────────────
const journeyMessageSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    user_email: { type: String, required: true },
    user_name: { type: String },
    text: { type: String, required: true },
    type: { type: String, enum: ['message', 'update', 'alert'], default: 'message' },
    created_by: { type: String },
  },
  { timestamps: true },
);
journeyMessageSchema.index({ journey_id: 1, createdAt: 1 });

// ─── LiveLocation ─────────────────────────────────────────────────────────────
const liveLocationSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    user_email: { type: String, required: true },
    user_name: { type: String },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    accuracy: { type: Number },
    sharing: { type: Boolean, default: false },
    description: { type: String, maxlength: 1000 },
    created_by: { type: String },
  },
  { timestamps: true },
);
liveLocationSchema.index({ journey_id: 1, user_email: 1 });

// ─── ItineraryProposal ────────────────────────────────────────────────────────
const itineraryProposalSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    title: { type: String, required: true },
    description: { type: String },
    proposed_by_email: { type: String, required: true },
    proposed_by_name: { type: String },
    status: { type: String, enum: ['open', 'approved', 'rejected'], default: 'open' },
    votes_for: { type: Number, default: 0 },
    votes_against: { type: Number, default: 0 },
    voter_emails: { type: String },
    created_by: { type: String },
  },
  { timestamps: true },
);
itineraryProposalSchema.index({ journey_id: 1 });

// ─── ItemComment ──────────────────────────────────────────────────────────────
const itemCommentSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    item_type: { type: String, required: true, enum: ['packing', 'expense', 'stop'] },
    item_id: { type: String, required: true },
    item_name: { type: String },
    user_email: { type: String, required: true },
    user_name: { type: String },
    text: { type: String, required: true },
    created_by: { type: String },
  },
  { timestamps: true },
);
itemCommentSchema.index({ journey_id: 1, item_id: 1 });

// ─── PhotoComment ─────────────────────────────────────────────────────────────
const photoCommentSchema = new mongoose.Schema(
  {
    photo_id: { type: mongoose.Schema.Types.ObjectId, ref: 'TripPhoto', required: true },
    user_email: { type: String, required: true },
    user_name: { type: String },
    text: { type: String, required: true },
    created_by: { type: String },
  },
  { timestamps: true },
);
photoCommentSchema.index({ photo_id: 1 });

// ─── PhotoLike ────────────────────────────────────────────────────────────────
const photoLikeSchema = new mongoose.Schema(
  {
    photo_id: { type: mongoose.Schema.Types.ObjectId, ref: 'TripPhoto', required: true },
    user_email: { type: String, required: true },
    user_name: { type: String },
    description: { type: String, maxlength: 1000 },
    created_by: { type: String },
  },
  { timestamps: true },
);
photoLikeSchema.index({ photo_id: 1, user_email: 1 }, { unique: true });

// ─── StopVote ─────────────────────────────────────────────────────────────────
const stopVoteSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    stop_name: { type: String, required: true },
    vote: { type: String, required: true, enum: ['yes', 'no', 'maybe'], default: 'yes' },
    user_email: { type: String, required: true },
    user_name: { type: String },
    comment: { type: String },
    created_by: { type: String },
  },
  { timestamps: true },
);
stopVoteSchema.index({ journey_id: 1, stop_name: 1, user_email: 1 });

// ─── Notification ─────────────────────────────────────────────────────────────
const notificationSchema = new mongoose.Schema(
  {
    user_email: { type: String, required: true },
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey' },
    type: {
      type: String,
      required: true,
      enum: ['departure', 'stop', 'budget_warning', 'budget_exceeded'],
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
    event_date: { type: Date },
    description: { type: String, maxlength: 1000 },
    created_by: { type: String },
  },
  { timestamps: true },
);
notificationSchema.index({ user_email: 1, read: 1 });

// ─── NotificationPreference ───────────────────────────────────────────────────
const notificationPreferenceSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey' },
    notify_before_minutes: {
      type: Number,
      enum: [30, 60, 120, 360, 1440, 2880],
      default: 1440,
    },
    notify_departure: { type: Boolean, default: true },
    notify_stops: { type: Boolean, default: false },
    notify_budget: { type: Boolean, default: true },
    enabled: { type: Boolean, default: true },
    description: { type: String, maxlength: 1000 },
    created_by: { type: String },
  },
  { timestamps: true },
);
notificationPreferenceSchema.index({ created_by: 1 });

// ─── UserProfile ──────────────────────────────────────────────────────────────
const userProfileSchema = new mongoose.Schema(
  {
    user_id: { type: String, index: true },
    uid: { type: String, index: true },
    email: { type: String, trim: true, lowercase: true, index: true },
    full_name: { type: String, required: true, trim: true },
    phone: { type: String },
    id_type: {
      type: String,
      enum: ['passport', 'drivers_license', 'national_id', 'aadhar'],
    },
    id_number: { type: String },
    id_proof_url: { type: String },
    address: { type: String },
    emergency_contact: { type: String },
    profile_complete: { type: Boolean, default: false },
    description: { type: String, maxlength: 1000 },
    created_by: { type: String },
  },
  { timestamps: true },
);

module.exports = {
  KanbanCard: mongoose.model('KanbanCard', kanbanCardSchema),
  TripPhoto: mongoose.model('TripPhoto', tripPhotoSchema),
  JourneyMessage: mongoose.model('JourneyMessage', journeyMessageSchema),
  LiveLocation: mongoose.model('LiveLocation', liveLocationSchema),
  ItineraryProposal: mongoose.model('ItineraryProposal', itineraryProposalSchema),
  ItemComment: mongoose.model('ItemComment', itemCommentSchema),
  PhotoComment: mongoose.model('PhotoComment', photoCommentSchema),
  PhotoLike: mongoose.model('PhotoLike', photoLikeSchema),
  StopVote: mongoose.model('StopVote', stopVoteSchema),
  Notification: mongoose.model('Notification', notificationSchema),
  NotificationPreference: mongoose.model('NotificationPreference', notificationPreferenceSchema),
  UserProfile: mongoose.model('UserProfile', userProfileSchema),
};
