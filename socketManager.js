const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io;

/**
 * Initialize Socket.IO with JWT-authenticated connections.
 * Each user joins a personal room `user:<userId>` for targeted notifications.
 */
const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN || '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // ─── Authentication Middleware ──────────────────────────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.query.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      socket.userId = decoded.userId;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      return next(new Error('Invalid or expired token'));
    }
  });

  // ─── Connection Handler ────────────────────────────────────────────────────
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.userId} (${socket.userRole})`);

    // Join personal room for targeted notifications
    socket.join(`user:${socket.userId}`);

    // Faculty can join exam monitoring rooms
    socket.on('join:exam-monitor', (examId) => {
      if (socket.userRole === 'faculty' || socket.userRole === 'admin') {
        socket.join(`exam:${examId}`);
        console.log(`User ${socket.userId} monitoring exam ${examId}`);
      }
    });

    socket.on('leave:exam-monitor', (examId) => {
      socket.leave(`exam:${examId}`);
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log(`🔌 Socket disconnected: ${socket.userId} - ${reason}`);
    });
  });

  console.log('📡 Socket.IO initialized');
  return io;
};

/**
 * Get the Socket.IO instance.
 * @returns {Server}
 */
const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO is not initialized');
  }
  return io;
};

module.exports = { initSocket, getIO };
