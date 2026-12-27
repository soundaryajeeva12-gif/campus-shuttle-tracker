const mongoose = require('mongoose');

const STATUSES = ['running', 'charging', 'lunch_break', 'driver_absent', 'other'];

const shuttleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    status: { type: String, enum: STATUSES, default: 'driver_absent' },
    statusNote: { type: String, default: '' },
    expectedBackAt: { type: Date, default: null },
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      updatedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Shuttle', shuttleSchema);
module.exports.STATUSES = STATUSES;