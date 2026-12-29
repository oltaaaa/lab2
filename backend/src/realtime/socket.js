import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { userFromToken } from '../middleware/auth.js';

let io;

/**
 * Rooms:
 *   user:<id>          every tab of one user
 *   perm:<permission>  all staff with that permission (e.g. perm:bookings.manage)
 */
export function initSocket(httpServer) {
  io = new Server(httpServer, { cors: { origin: env.corsOrigins, credentials: true } });

  // Guests may connect too: they only receive public broadcasts (CMS changes)
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next();
    try {
      socket.data.user = await userFromToken(token);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    if (!user) return;
    socket.join([`user:${user.id}`, ...user.permissions.map((p) => `perm:${p}`)]);

    socket.on('chat:typing', (payload) => {
      const name = user.first_name;
      if (user.permissions.includes('chat.support')) {
        const customerId = Number(payload?.customerId);
        if (Number.isInteger(customerId)) socket.to(`user:${customerId}`).emit('chat:typing', { customerId, name });
      } else {
        socket.to('perm:chat.support').emit('chat:typing', { customerId: user.id, name });
      }
    });
  });
}

export const emitToUser = (userId, event, data) => io?.to(`user:${userId}`).emit(event, data);
export const emitToPermission = (permission, event, data) => io?.to(`perm:${permission}`).emit(event, data);
export const broadcast = (event, data) => io?.emit(event, data);
/** Closes live connections when an account is disabled or its roles change. */
export const disconnectUser = (userId) => io?.in(`user:${userId}`).disconnectSockets(true);
