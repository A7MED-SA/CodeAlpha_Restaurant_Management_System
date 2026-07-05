import { Server } from 'socket.io';
import { ServerToClientEvents, ClientToServerEvents } from './events.types';

let io: Server<ClientToServerEvents, ServerToClientEvents> | null = null;

const noopHandler = {
  to: () => noopHandler,
  emit: () => {},
} as unknown as Server<ClientToServerEvents, ServerToClientEvents>;

export function getIO(): Server<ClientToServerEvents, ServerToClientEvents> {
  if (!io) return noopHandler;
  return io;
}

export function setIO(instance: Server<ClientToServerEvents, ServerToClientEvents>): void {
  io = instance;
}

export function registerSocketHandlers(io: Server<ClientToServerEvents, ServerToClientEvents>): void {
  io.on('connection', (socket) => {
    const { branchId, role } = socket.handshake.auth;

    socket.join(`branch:${branchId}`);
    if (role === 'KITCHEN') socket.join(`branch:${branchId}:kitchen`);
    if (role === 'WAITER') socket.join(`branch:${branchId}:waiters`);
    if (role === 'BRANCH_MANAGER' || role === 'SUPER_ADMIN') {
      socket.join(`branch:${branchId}:admin`);
    }
  });
}
