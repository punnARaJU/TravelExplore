const mongoose = require('mongoose');

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD', 'CHF', 'SGD', 'AED'];

const accommodationBookingSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    property_name: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    check_in: { type: Date, required: true },
    check_out: { type: Date, required: true },
    accommodation_type: {
      type: String,
      enum: ['budget_hotel', 'standard_hotel', 'luxury_hotel', 'hostel', 'guest_house', 'apartment', 'resort'],
      default: 'budget_hotel',
    },
    room_type: {
      type: String,
      enum: ['single', 'double', 'twin', 'suite', 'dormitory'],
      default: 'double',
    },
    guests: { type: Number, default: 1 },
    price_per_night: { type: Number },
    total_cost: { type: Number },
    currency: { type: String, enum: CURRENCIES, default: 'USD' },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'],
      default: 'pending',
    },
    booking_reference: { type: String },
    amenities: { type: String },
    contact_phone: { type: String },
    notes: { type: String },
    created_by: { type: String },
  },
  { timestamps: true },
);

accommodationBookingSchema.index({ journey_id: 1 });

module.exports = mongoose.model('AccommodationBooking', accommodationBookingSchema);
