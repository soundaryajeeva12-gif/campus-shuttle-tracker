const mongoose = require('mongoose');

const pickupRequestSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    shuttle: { type: mongoose.Schema.Types.ObjectId, ref: 'Shuttle', required: true },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    hasLuggage: { type: Boolean, default: false },
    note: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'picked_up', 'cancelled'], default: 'pending' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PickupRequest', pickupRequestSchema);