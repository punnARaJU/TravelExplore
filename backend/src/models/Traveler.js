const mongoose = require('mongoose');

const travelerSchema = new mongoose.Schema(
  {
    journey_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Journey', required: true },
    full_name: { type: String, required: true, trim: true },
    age: { type: Number },
    gender: { type: String, enum: ['male', 'female', 'other'] },
    phone: { type: String, trim: true },
    id_type: {
      type: String,
      required: true,
      enum: ['passport', 'drivers_license', 'national_id', 'aadhar'],
    },
    id_number: { type: String, required: true, trim: true },
    id_proof_url: { type: String },
    emergency_contact: { type: String },
    is_primary: { type: Boolean, default: false },
    description: { type: String, maxlength: 1000 },
    created_by: { type: String }, // user email
  },
  { timestamps: true },
);

travelerSchema.index({ journey_id: 1 });
travelerSchema.index({ created_by: 1 });

module.exports = mongoose.model('Traveler', travelerSchema);
