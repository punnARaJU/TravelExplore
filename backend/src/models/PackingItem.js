const mongoose = require('mongoose');

const packingItemSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    item_name: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ['clothing', 'toiletries', 'electronics', 'documents', 'medicines', 'accessories', 'food', 'sports', 'baby', 'other'],
      default: 'other',
    },
    quantity: { type: Number, default: 1 },
    assigned_to_traveler_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Traveler' },
    is_packed: { type: Boolean, default: false },
    priority: {
      type: String,
      enum: ['essential', 'important', 'optional'],
      default: 'important',
    },
    notes: { type: String },
    created_by: { type: String },
  },
  { timestamps: true },
);

packingItemSchema.index({ journey_id: 1 });

module.exports = mongoose.model('PackingItem', packingItemSchema);
