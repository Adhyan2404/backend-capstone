require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const app = require('./app');
const { initSocket } = require('./socket/socketManager');
const { examEvents } = require('./events/examEvents');

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/exam_management';

// ─── Create HTTP Server ─────────────────────────────────────────────────────────
const server = http.createServer(app);

// ─── Initialize Socket.IO ───────────────────────────────────────────────────────
initSocket(server);

// ─── Initialize EventEmitter Listeners ──────────────────────────────────────────
examEvents.initialize();

// ─── Connect to MongoDB and Start Server ────────────────────────────────────────
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(`Socket.IO ready for connections`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });

// ─── Graceful Shutdown ──────────────────────────────────────────────────────────
process.on('SIGTERM', async () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(async () => {
    await mongoose.connection.close();
    process.exit(0);
  });
});
