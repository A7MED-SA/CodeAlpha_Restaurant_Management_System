# Socket Events

## Overview

The API uses Socket.io for real-time communication. Clients authenticate via token in `socket.handshake.auth.token`.

Upon connection, each socket joins a `branch:{branchId}` room. Additional rooms are joined based on role:

| Role | Room |
|------|------|
| KITCHEN | `branch:{branchId}:kitchen` |
| WAITER | `branch:{branchId}:waiters` |
| BRANCH_MANAGER, SUPER_ADMIN | `branch:{branchId}:admin` |

---

## Server → Client Events

### `order:new`

Emitted when a new order is created.

```typescript
interface OrderNewPayload {
  orderId: string;           // UUID
  tableNumber: number;
  items: Array<{
    menuItemName: string;
    quantity: number;
  }>;
  status: string;            // "PENDING"
}
```

**Target rooms:** `branch:{branchId}:admin`, `branch:{branchId}:kitchen`, `branch:{branchId}:waiters`

---

### `order:statusUpdated`

Emitted when an order's status changes.

```typescript
interface OrderStatusUpdatedPayload {
  orderId: string;           // UUID
  newStatus: string;         // "PREPARING" | "READY" | "SERVED" | "CANCELLED"
  tableNumber: number;
}
```

**Target rooms:** `branch:{branchId}:admin`, `branch:{branchId}:kitchen`, `branch:{branchId}:waiters`

---

### `inventory:lowStock`

Emitted when inventory drops below reorder threshold after an order is processed.

```typescript
interface InventoryLowStockPayload {
  itemName: string;
  quantityInStock: number;
  threshold: number;
  branchId: string;          // UUID
}
```

**Target rooms:** `branch:{branchId}:admin`

---

### `table:statusChanged`

Emitted when a table's status changes (e.g., OCCUPIED → AVAILABLE).

```typescript
interface TableStatusChangedPayload {
  tableId: string;           // UUID
  status: string;            // "AVAILABLE" | "OCCUPIED" | "RESERVED" | "OUT_OF_SERVICE"
  tableNumber: number;
}
```

**Target rooms:** `branch:{branchId}:admin`, `branch:{branchId}:waiters`

---

## Client → Server Events

Currently no client-to-server socket events are implemented. All mutations go through REST endpoints.
