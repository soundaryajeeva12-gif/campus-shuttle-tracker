const jwt = require('jsonwebtoken');
const Shuttle = require('./models/Shuttle');
const User = require('./models/User');

const lastSave = {};

function initSocket(io) {
  // only logged-in users can connect
  io.use((socket, next) => {
    try {
      socket.user = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
      next();
    } catch (e) {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', async (socket) => {
    const { id, role } = socket.user;
    socket.join(`user:${id}`);

    if (role === 'driver') {
      const driver = await User.findById(id);
      socket.shuttleId = String(driver.shuttle);
      socket.join(`driver:${socket.shuttleId}`);
    } else {
      socket.join('students');
    }

    socket.on('driver:location', async ({ lat, lng }) => {
      if (role !== 'driver' || typeof lat !== 'number' || typeof lng !== 'number') return;
      const now = Date.now();

      // push to everyone instantly
      io.emit('shuttle:location', { id: socket.shuttleId, lat, lng, updatedAt: now });

      // save to the database only every 10 seconds (throttling)
      if (!lastSave[socket.shuttleId] || now - lastSave[socket.shuttleId] > 10000) {
        lastSave[socket.shuttleId] = now;
        await Shuttle.findByIdAndUpdate(socket.shuttleId, {
          location: { lat, lng, updatedAt: new Date(now) },
        });
      }
    });
  });
}

module.exports = initSocket;