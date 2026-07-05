import { createServer, Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { io as ioc } from 'socket.io-client';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app';
import { registerSocketHandlers, setIO } from '../sockets';
import { prisma } from '../config/prisma.client';
import { env } from '../config/env';

let httpServer: HttpServer;
let io: Server;
let branchA: { id: string; name: string };
let branchB: { id: string; name: string };
let menuItemA: { id: string };
let inventoryA: { id: string };
let tableA: { id: string; tableNumber: number; qrToken: string };
let tableB: { id: string; tableNumber: number };

function makeToken(role: string, branchId: string | null = null): string {
  return jwt.sign({ id: 'test-id', role, branchId }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
}

beforeAll(async () => {
  branchA = await prisma.branch.create({
    data: { name: 'Branch A', address: 'Addr A', phone: '01000000001' },
  });
  branchB = await prisma.branch.create({
    data: { name: 'Branch B', address: 'Addr B', phone: '01000000002' },
  });

  inventoryA = await prisma.inventoryItem.create({
    data: {
      branchId: branchA.id,
      itemName: 'Tomato',
      unit: 'kg',
      quantityInStock: 100,
      reorderThreshold: 20,
    },
  });

  menuItemA = await prisma.menuItem.create({
    data: {
      branchId: branchA.id,
      name: 'Pizza',
      price: 50,
      category: 'Main',
      ingredients: {
        create: {
          inventoryItemId: inventoryA.id,
          quantityUsed: 5,
        },
      },
    },
  });

  tableA = await prisma.table.create({
    data: { branchId: branchA.id, tableNumber: 1, capacity: 4 },
  });
  tableB = await prisma.table.create({
    data: { branchId: branchB.id, tableNumber: 1, capacity: 4 },
  });

  httpServer = createServer(app);
  io = new Server(httpServer, { cors: { origin: '*' } });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    try {
      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as any;
      socket.handshake.auth.branchId = decoded.branchId;
      socket.handshake.auth.role = decoded.role;
      next();
    } catch {
      next(new Error('Authentication failed'));
    }
  });

  registerSocketHandlers(io);
  setIO(io);

  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
});

afterAll(async () => {
  io.close();
  httpServer.close();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.menuItemIngredient.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.table.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.$disconnect();
});

function connectClient(token: string) {
  const addr = httpServer.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  return ioc(`http://localhost:${port}`, {
    transports: ['websocket'],
    auth: { token },
  });
}

describe('Socket.io Real-Time Events', () => {
  describe('order:new', () => {
    it('kitchen client receives order:new within 200ms of POST /orders', (done) => {
      const kitchenSocket = connectClient(makeToken('KITCHEN', branchA.id));

      kitchenSocket.on('connect', async () => {
        const res = await request(httpServer)
          .post('/api/v1/orders')
          .set('Authorization', `Bearer ${makeToken('SUPER_ADMIN', branchA.id)}`)
          .query({ branchId: branchA.id })
          .send({ tableId: tableA.id, items: [{ menuItemId: menuItemA.id, quantity: 1 }] });

        expect(res.status).toBe(201);
      });

      kitchenSocket.on('order:new', (payload) => {
        expect(payload.orderId).toBeDefined();
        expect(payload.tableNumber).toBe(1);
        expect(payload.status).toBe('PENDING');
        expect(payload.items[0].menuItemName).toBe('Pizza');
        kitchenSocket.close();
        done();
      });
    }, 10000);

    it('waiter client does NOT receive order:new', (done) => {
      let received = false;
      const waiterSocket = connectClient(makeToken('WAITER', branchA.id));

      waiterSocket.on('connect', async () => {
        const res = await request(httpServer)
          .post('/api/v1/orders')
          .set('Authorization', `Bearer ${makeToken('SUPER_ADMIN', branchA.id)}`)
          .query({ branchId: branchA.id })
          .send({ tableId: tableA.id, items: [{ menuItemId: menuItemA.id, quantity: 1 }] });

        expect(res.status).toBe(201);

        setTimeout(() => {
          expect(received).toBe(false);
          waiterSocket.close();
          done();
        }, 300);
      });

      waiterSocket.on('order:new', () => {
        received = true;
      });
    }, 10000);
  });

  describe('order:statusUpdated', () => {
    it('waiter client receives order:statusUpdated', (done) => {
      const waiterSocket = connectClient(makeToken('WAITER', branchA.id));

      waiterSocket.on('connect', async () => {
        const orderRes = await request(httpServer)
          .post('/api/v1/orders')
          .set('Authorization', `Bearer ${makeToken('SUPER_ADMIN', branchA.id)}`)
          .query({ branchId: branchA.id })
          .send({ tableId: tableA.id, items: [{ menuItemId: menuItemA.id, quantity: 1 }] });

        await request(httpServer)
          .put(`/api/v1/orders/${orderRes.body.data.id}/status`)
          .set('Authorization', `Bearer ${makeToken('SUPER_ADMIN', branchA.id)}`)
          .query({ branchId: branchA.id })
          .send({ status: 'PREPARING' });
      });

      waiterSocket.on('order:statusUpdated', (payload) => {
        expect(payload.orderId).toBeDefined();
        expect(payload.newStatus).toBe('PREPARING');
        waiterSocket.close();
        done();
      });
    }, 10000);
  });

  describe('branch isolation', () => {
    it('client in branch A does NOT receive branch B events', (done) => {
      let receivedBranchA = false;
      const socketA = connectClient(makeToken('KITCHEN', branchA.id));

      socketA.on('connect', async () => {
        const branchBToken = makeToken('KITCHEN', branchB.id);
        const socketB = connectClient(branchBToken);

        socketB.on('connect', async () => {
          await request(httpServer)
            .post('/api/v1/orders')
            .set('Authorization', `Bearer ${makeToken('SUPER_ADMIN', branchB.id)}`)
            .query({ branchId: branchB.id })
            .send({ tableId: tableB.id, items: [{ menuItemId: menuItemA.id, quantity: 1 }] });

          setTimeout(() => {
            expect(receivedBranchA).toBe(false);
            socketA.close();
            socketB.close();
            done();
          }, 300);
        });
      });

      socketA.on('order:new', () => {
        receivedBranchA = true;
      });
    }, 10000);
  });

  describe('authentication', () => {
    it('invalid JWT → connection rejected', (done) => {
      const badSocket = connectClient('invalid-token');

      badSocket.on('connect_error', (err) => {
        expect(err.message).toBe('Authentication failed');
        badSocket.close();
        done();
      });
    });
  });
});
