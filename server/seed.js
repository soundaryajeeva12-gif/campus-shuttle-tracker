const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Shuttle = require('./models/Shuttle');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await User.deleteMany({ role: 'driver' });
  await Shuttle.deleteMany({});

  const s1 = await Shuttle.create({ name: 'Shuttle 1' });
  const s2 = await Shuttle.create({ name: 'Shuttle 2' });
  const pw = await bcrypt.hash('driver123', 10);

  await User.create({ name: 'Driver One', email: 'driver1@test.com', password: pw, role: 'driver', shuttle: s1._id });
  await User.create({ name: 'Driver Two', email: 'driver2@test.com', password: pw, role: 'driver', shuttle: s2._id });

  console.log('Seeded 2 shuttles and 2 drivers');
  process.exit(0);
})();