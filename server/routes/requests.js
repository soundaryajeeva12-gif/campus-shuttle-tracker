const express = require('express');
const PickupRequest = require('../models/PickupRequest');
const Shuttle = require('../models/Shuttle');
const User = require('../models/User');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

// Student creates a pickup request
router.post('/', protect, requireRole('student'), async (req, res) => {
  const { shuttleId, lat, lng, hasLuggage = false, note = '' } = req.body;
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({ message: 'Location is required' });
  }
  const shuttle = await Shuttle.findById(shuttleId);
  if (!shuttle) return res.status(404).json({ message: 'Shuttle not found' });

  if (shuttle.status !== 'running') {
    return res.status(400).json({
      message: `${shuttle.name} is not running right now (${shuttle.status.replace('_', ' ')})`,
    });
  }

  // a student can have only one active request
  await PickupRequest.updateMany(
    { student: req.user.id, status: 'pending' },
    { status: 'cancelled' }
  );

  const created = await PickupRequest.create({
    student: req.user.id,
    shuttle: shuttle._id,
    location: { lat, lng },
    hasLuggage,
    note,
  });
  const populated = await created.populate('student', 'name');

  req.app.get('io').to(`driver:${shuttle._id}`).emit('request:new', populated);
  res.status(201).json(populated);
});

// Student's current pending request
router.get('/mine', protect, requireRole('student'), async (req, res) => {
  const doc = await PickupRequest.findOne({ student: req.user.id, status: 'pending' }).sort('-createdAt');
  res.json(doc);
});

// Driver's pending requests
router.get('/pending', protect, requireRole('driver'), async (req, res) => {
  const driver = await User.findById(req.user.id);
  const list = await PickupRequest.find({ shuttle: driver.shuttle, status: 'pending' })
    .populate('student', 'name')
    .sort('createdAt');
  res.json(list);
});

// Driver marks picked up
router.patch('/:id/pickup', protect, requireRole('driver'), async (req, res) => {
  const driver = await User.findById(req.user.id);
  const doc = await PickupRequest.findById(req.params.id);
  if (!doc || String(doc.shuttle) !== String(driver.shuttle)) {
    return res.status(404).json({ message: 'Request not found' });
  }
  doc.status = 'picked_up';
  await doc.save();
  const io = req.app.get('io');
  const payload = { id: doc._id, status: doc.status };
  io.to(`driver:${doc.shuttle}`).emit('request:update', payload);
  io.to(`user:${doc.student}`).emit('request:update', payload);
  res.json(payload);
});

// Student cancels
router.patch('/:id/cancel', protect, requireRole('student'), async (req, res) => {
  const doc = await PickupRequest.findOne({ _id: req.params.id, student: req.user.id });
  if (!doc) return res.status(404).json({ message: 'Request not found' });
  doc.status = 'cancelled';
  await doc.save();
  const payload = { id: doc._id, status: doc.status };
  req.app.get('io').to(`driver:${doc.shuttle}`).emit('request:update', payload);
  res.json(payload);
});

module.exports = router;