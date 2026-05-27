const mongoose = require('mongoose');

const stoppingPointSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    location_name: { type: String, required: true, trim: true },
    arrival_time: { type: Date },
    departure_time: { type: Date },
    purpose: { type: String },
    order: { type: Number },
    description: { type: String, maxlength: 1000 },
    created_by: { type: String },
  },
  { timestamps: true },
);

stoppingPointSchema.index({ journey_id: 1, order: 1 });

module.exports = mongoose.model('StoppingPoint', stoppingPointSchema);
