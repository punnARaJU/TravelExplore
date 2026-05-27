const mongoose = require('mongoose');

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD', 'CHF', 'SGD', 'AED'];

const cabBookingSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    pickup_location: { type: String, required: true, trim: true },
    dropoff_location: { type: String, required: true, trim: true },
    pickup_date: { type: Date, required: true },
    cab_type: {
      type: String,
      required: true,
      enum: ['economy', 'standard', 'premium', 'suv', 'shared'],
      default: 'economy',
    },
    passengers: { type: Number, default: 1 },
    estimated_cost: { type: Number },
    currency: { type: String, enum: CURRENCIES, default: 'USD' },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'pending',
    },
    provider: { type: String },
    booking_reference: { type: String },
    notes: { type: String },
    created_by: { type: String },
  },
  { timestamps: true },
);

cabBookingSchema.index({ journey_id: 1 });

module.exports = mongoose.model('CabBooking', cabBookingSchema);
