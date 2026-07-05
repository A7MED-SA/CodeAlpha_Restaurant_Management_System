import { createServer } from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma.client';
import { registerSocketHandlers, setIO } from './sockets';
import { ServerToClientEvents, ClientToServerEvents } from './sockets/events.types';

async function main() {
  await prisma.$connect();
  console.log('Connected to database');

  const httpServer = createServer(app);

  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: { origin: env.CORS_ALLOWED_ORIGIN },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    try {
      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as {
        branchId: string;
        role: string;
      };
      socket.handshake.auth.branchId = decoded.branchId;
      socket.handshake.auth.role = decoded.role;
      next();
    } catch {
      next(new Error('Authentication failed'));
    }
  });

  registerSocketHandlers(io);
  setIO(io);

  httpServer.listen(env.PORT, () => {
    console.log(`Server running on port ${env.PORT}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
