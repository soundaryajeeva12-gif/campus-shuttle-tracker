const express = require('express');
const Shuttle = require('../models/Shuttle');
const User = require('../models/User');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

const summary = (s) => ({
  id: s._id,
  name: s.name,
  status: s.status,
  statusNote: s.statusNote,
  expectedBackAt: s.expectedBackAt,
  location: s.location,
});

router.get('/', protect, async (req, res) => {
  const shuttles = await Shuttle.find().sort('name');
  res.json(shuttles.map(summary));
});

router.patch('/status', protect, requireRole('driver'), async (req, res) => {
  const { status, statusNote = '', expectedBackAt = null } = req.body;
  if (!Shuttle.STATUSES.includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const driver = await User.findById(req.user.id);
  const shuttle = await Shuttle.findByIdAndUpdate(
    driver.shuttle,
    { status, statusNote, expectedBackAt: expectedBackAt || null },
    { new: true }
  );
  req.app.get('io').emit('shuttle:status', summary(shuttle));
  res.json(summary(shuttle));
});

module.exports = router;