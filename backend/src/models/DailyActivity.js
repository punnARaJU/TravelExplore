const mongoose = require('mongoose');

const dailyActivitySchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    day_number: { type: Number, required: true },
    date: { type: Date },
    time: { type: String },
    title: { type: String, required: true, trim: true },
    location: { type: String },
    notes: { type: String },
    category: {
      type: String,
      enum: ['transport', 'accommodation', 'food', 'sightseeing', 'activity', 'shopping', 'rest', 'other'],
      default: 'sightseeing',
    },
    duration_minutes: { type: Number },
    cost: { type: Number },
    created_by: { type: String },
  },
  { timestamps: true },
);

dailyActivitySchema.index({ journey_id: 1, day_number: 1 });

module.exports = mongoose.model('DailyActivity', dailyActivitySchema);
