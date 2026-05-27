const mongoose = require('mongoose');

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD', 'CHF', 'SGD', 'AED'];

const expenseSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    description: { type: String },
    amount: { type: Number, required: true },
    currency: { type: String, enum: CURRENCIES, default: 'USD' },
    category: {
      type: String,
      required: true,
      enum: ['flights', 'accommodation', 'food', 'activities', 'transport', 'shopping', 'health', 'other'],
      default: 'other',
    },
    date: { type: Date },
    created_by: { type: String },
  },
  { timestamps: true },
);

expenseSchema.index({ journey_id: 1 });
expenseSchema.index({ journey_id: 1, category: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
