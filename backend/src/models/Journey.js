const mongoose = require('mongoose');

const journeySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    starting_point: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    starting_date: { type: Date },
    status: {
      type: String,
      enum: ['planned', 'in_progress', 'completed', 'cancelled'],
      default: 'planned',
    },
    transport_mode: {
      type: String,
      enum: ['car', 'bus', 'train', 'flight', 'bike', 'other'],
    },
    notes: { type: String },
    budget: { type: Number },
    budget_currency: {
      type: String,
      enum: ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD', 'CHF', 'SGD', 'AED'],
      default: 'USD',
    },
    created_by: { type: String }, // user email
  },
  { timestamps: true },
);

journeySchema.index({ created_by: 1 });
journeySchema.index({ status: 1 });

module.exports = mongoose.model('Journey', journeySchema);
