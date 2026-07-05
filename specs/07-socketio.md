# Spec 07: Socket.io Real-Time Layer

## 1. Dependencies
- Phase 5 (Orders) complete — socket emit points exist as placeholders
- Phase 3 (Inventory) for low-stock events
- `socket.io` npm package

## 2. Typed Events

```typescript
// sockets/events.types.ts
export interface ServerToClientEvents {
  'order:new': (payload: {
    orderId: string;
    tableNumber: number;
    items: Array<{ menuItemName: string; quantity: number }>;
    status: string;
  }) => void;

  'order:statusUpdated': (payload: {
    orderId: string;
    newStatus: string;
    tableNumber: number;
  }) => void;

  'inventory:lowStock': (payload: {
    itemName: string;
    quantityInStock: number;
    threshold: number;
    branchId: string;
  }) => void;

  'table:statusChanged': (payload: {
    tableId: string;
    status: string;
    tableNumber: number;
  }) => void;
}

export interface ClientToServerEvents {
  // No client-initiated events currently — all events are server-emitted
}

export interface SocketAuthPayload {
  branchId: string;
  role: 'SUPER_ADMIN' | 'BRANCH_MANAGER' | 'WAITER' | 'KITCHEN';
}
```

## 3. Room Strategy

```
branch:${branchId}              → SUPER_ADMIN, BRANCH_MANAGER (all events)
branch:${branchId}:kitchen      → KITCHEN (order:new only)
branch:${branchId}:waiters      → WAITER (order:statusUpdated, table:statusChanged)
branch:${branchId}:admin        → BRANCH_MANAGER (inventory:lowStock)
```

## 4. Socket Handler

```typescript
// sockets/index.ts
import { Server, Socket } from 'socket.io';

export function registerSocketHandlers(io: Server<ClientToServerEvents, ServerToClientEvents>): void {
  io.on('connection', (socket: Socket) => {
    // JWT verified in handshake middleware
    const { branchId, role } = socket.handshake.auth as SocketAuthPayload;

    socket.join(`branch:${branchId}`);
    if (role === 'KITCHEN') socket.join(`branch:${branchId}:kitchen`);
    if (role === 'WAITER') socket.join(`branch:${branchId}:waiters`);

    // Manager + Super Admin see inventory alerts
    if (role === 'BRANCH_MANAGER' || role === 'SUPER_ADMIN') {
      socket.join(`branch:${branchId}:admin`);
    }

    socket.on('disconnect', () => {
      // Socket.io auto-leaves rooms on disconnect
    });
  });
}
```

## 5. Event Emit Points

| Event | When to Emit | Target Room | Location |
|-------|-------------|-------------|----------|
| `order:new` | After successful `createOrder()` transaction | `branch:{id}:kitchen` | End of `orders/service.ts` `createOrder()` |
| `order:statusUpdated` | After successful `updateOrderStatus()` | `branch:{id}:waiters`, `branch:{id}:kitchen` | End of `orders/service.ts` `updateOrderStatus()` |
| `inventory:lowStock` | After inventory deduction where `quantityInStock < reorderThreshold` | `branch:{id}:admin` | Inside inventory deduction loop in `createOrder()` |
| `table:statusChanged` | After table status update | `branch:{id}` | End of `tables/service.ts` `updateStatus()` |

## 6. Integration with Services

Inject `io` instance into service layer via constructor/dependency:

```typescript
// In controller, after service call succeeds:
const order = await orderService.createOrder(data);
io.to(`branch:${data.branchId}:kitchen`).emit('order:new', {
  orderId: order.id,
  tableNumber: order.table.tableNumber,
  items: order.items.map(i => ({ menuItemName: i.menuItem.name, quantity: i.quantity })),
  status: order.status
});
```

## 7. Server Setup

```typescript
// server.ts
import { createServer } from 'http';
import { Server } from 'socket.io';

const httpServer = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: { origin: process.env.CORS_ALLOWED_ORIGIN },
});

// JWT middleware for socket handshake
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET!);
    socket.handshake.auth.branchId = decoded.branchId;
    socket.handshake.auth.role = decoded.role;
    next();
  } catch {
    next(new Error('Authentication failed'));
  }
});

registerSocketHandlers(io);
httpServer.listen(PORT);
```

## 8. Error Scenarios

| Scenario | Behavior |
|----------|----------|
| Invalid JWT in handshake | Connection rejected with 'Authentication failed' |
| Client disconnects | All rooms left automatically |
| Redis adapter not configured | Falls back to in-memory (single instance) |
| Emit to empty room | No-op (no error) |

## 9. Required Tests

| Test | Type |
|------|------|
| Kitchen client receives `order:new` within 200ms of POST /orders | Integration (Socket) |
| Waiter client does NOT receive `order:new` | Integration (Isolation) |
| Waiter client receives `order:statusUpdated` | Integration (Socket) |
| Client in branch A does NOT receive branch B events | Integration (Isolation) |
| Invalid JWT → connection rejected | Integration (Socket) |
