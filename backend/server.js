import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import mongoose from 'mongoose';
import { Server as IOServer } from 'socket.io';

import authRoutes from './src/routes/auth.js';
import messageRoutes from './src/routes/messages.js';
import { socketAuthMiddleware, getSocketUser } from './src/utils/socketAuth.js';
import Message from './src/models/Message.js';

// --- Swagger ---
import { swaggerSpec, swaggerUi } from './swagger.js';

const app = express();
const server = http.createServer(app);

// --- Middlewares ---
app.use(cors({ origin: ['http://localhost:5173'], credentials: true }));
app.use(express.json());

// --- API Routes ---
// Set all your API routes under /api
app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);

// --- Swagger Docs ---
// Make Swagger reflect the same /api base path
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// --- Socket.IO Setup ---
const io = new IOServer(server, {
  cors: { origin: ['http://localhost:5173'], credentials: true },
});

// --- Online Users Tracking ---
let onlineUsers = {};

// --- Socket.IO Authentication ---
io.use(socketAuthMiddleware);

// --- Socket.IO Event Handlers ---
io.on('connection', (socket) => {
  const user = getSocketUser(socket);
  if (!user) return;

  console.log('✅ Connected:', user.username);

  let currentRoom = 'lobby';
  socket.join(currentRoom);
  onlineUsers[currentRoom] ||= [];
  if (!onlineUsers[currentRoom].some(u => u.id === user.id)) {
    onlineUsers[currentRoom].push({ id: user.id, username: user.username });
  }
  io.to(currentRoom).emit('online:update', onlineUsers[currentRoom]);

  // --- Room Switching ---
  socket.on('room:join', (newRoom) => {
    try {
      socket.leave(currentRoom);

      if (onlineUsers[currentRoom]) {
        onlineUsers[currentRoom] = onlineUsers[currentRoom].filter(u => u.id !== user.id);
        io.to(currentRoom).emit('online:update', onlineUsers[currentRoom]);
      }

      currentRoom = newRoom || 'lobby';
      socket.join(currentRoom);
      onlineUsers[currentRoom] ||= [];
      if (!onlineUsers[currentRoom].some(u => u.id === user.id)) {
        onlineUsers[currentRoom].push({ id: user.id, username: user.username });
      }

      io.to(currentRoom).emit('online:update', onlineUsers[currentRoom]);
      socket.emit('room:joined', currentRoom);
    } catch (err) {
      console.error('❌ Room join error:', err.stack || err);
    }
  });

  // --- Chat Message ---
  socket.on('chat:message', async ({ text, room = currentRoom }) => {
    if (!text?.trim()) return;
    try {
      const msg = await Message.create({
        userId: user.id,
        username: user.username,
        text: text.trim(),
        room,
      });
      io.to(room).emit('chat:message', msg);
    } catch (err) {
      console.error('❌ Chat message error:', err.stack || err);
    }
  });

  // --- Typing Indicator ---
  socket.on('typing', ({ room = currentRoom, isTyping }) => {
    try {
      socket.to(room).emit('typing:update', {
        username: user.username,
        isTyping,
      });
    } catch (err) {
      console.error('❌ Typing error:', err.stack || err);
    }
  });

  // --- Read Receipts ---
  socket.on('message:read', async ({ messageIds, room = currentRoom }) => {
    try {
      if (messageIds?.length) {
        await Message.updateMany(
          { _id: { $in: messageIds } },
          { $addToSet: { readBy: user.id } }
        );
      } else {
        await Message.updateMany(
          { room, readBy: { $ne: user.id } },
          { $addToSet: { readBy: user.id } }
        );
      }

      const updated = await Message.find({ room })
        .sort({ createdAt: -1 })
        .limit(200);

      io.to(room).emit(
        'read:update',
        updated.map(m => ({ _id: m._id, readBy: m.readBy }))
      );
    } catch (err) {
      console.error('❌ Message read error:', err.stack || err);
    }
  });

  // --- Disconnect ---
  socket.on('disconnect', () => {
    console.log('❌ Disconnected:', user.username);
    if (onlineUsers[currentRoom]) {
      onlineUsers[currentRoom] = onlineUsers[currentRoom].filter(u => u.id !== user.id);
      io.to(currentRoom).emit('online:update', onlineUsers[currentRoom]);
    }
  });
});

// --- MongoDB Connection & Start ---
const start = async () => {
  try {
    const mongoHost = process.env.DOCKER_ENV ? 'mongo' : 'localhost';
    const mongoUri = `mongodb://${mongoHost}:27017/${process.env.MONGO_DB}`;
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log('✅ MongoDB connected');

    const PORT = process.env.PORT || 4000;
    server.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📖 Swagger docs available at http://localhost:${PORT}/api-docs`);
    });
  } catch (err) {
    console.error('❌ Mongo connection error:', err.stack || err);
    setTimeout(start, 5000);
  }
};

start();
