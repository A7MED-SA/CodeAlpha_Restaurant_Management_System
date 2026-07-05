# Spec 05: Orders Module (Core)

**Critical module** — most complex in the system. Handles order processing, state machine, inventory deduction, and concurrency.

## 1. Dependencies
- Phase 3 (Inventory & Menu) complete
- Phase 4 (Tables & QR) complete
- `branchScope` middleware proven
- `AppError` utility

## 2. Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| POST | `/api/v1/orders` | JWT | WAITER, BRANCH_MANAGER, SUPER_ADMIN | Create order (triggers inventory deduction + socket emit) |
| GET | `/api/v1/orders` | JWT | WAITER, KITCHEN, BRANCH_MANAGER, SUPER_ADMIN | List orders (with optional `?status=` filter) |
| GET | `/api/v1/orders/:id` | JWT | All staff roles | Get order details |
| PUT | `/api/v1/orders/:id/status` | JWT | KITCHEN, BRANCH_MANAGER, SUPER_ADMIN | Update order status (state machine enforced) |
| POST | `/api/v1/orders/:id/items` | JWT | WAITER, BRANCH_MANAGER, SUPER_ADMIN | Add items to existing order |
| DELETE | `/api/v1/orders/:id` | JWT | BRANCH_MANAGER, SUPER_ADMIN | Cancel order (validates state, restocks inventory) |

## 3. Zod Schemas

```typescript
// createOrderSchema
body: {
  tableId: string().uuid(),
  items: array({
    menuItemId: string().uuid(),
    quantity: number().int().positive(),
    notes: string().max(200).optional()
  }).min(1)
}

// updateOrderStatusSchema
params: { id: string().uuid() },
body: {
  status: enum(["PENDING", "PREPARING", "READY", "SERVED", "PAID", "CANCELLED"])
}

// addItemsToOrderSchema
params: { id: string().uuid() },
body: {
  items: array({
    menuItemId: string().uuid(),
    quantity: number().int().positive(),
    notes: string().max(200).optional()
  }).min(1)
}

// cancelOrderSchema
params: { id: string().uuid() }
```

## 4. State Machine: `isValidTransition()`

```
PENDING → PREPARING  ✓
PENDING → CANCELLED  ✓
PREPARING → READY    ✓
PREPARING → CANCELLED ✓ (Manager only override)
READY → SERVED       ✓
SERVED → PAID        ✓
All other transitions → ✗ (422)
```

```typescript
function isValidTransition(current: OrderStatus, next: OrderStatus, role?: UserRole): boolean {
  const transitions: Record<OrderStatus, OrderStatus[]> = {
    PENDING: ['PREPARING', 'CANCELLED'],
    PREPARING: ['READY', 'CANCELLED'],       // CANCELLED only with BRANCH_MANAGER or SUPER_ADMIN
    READY: ['SERVED'],
    SERVED: ['PAID'],
    PAID: [],
    CANCELLED: []
  };
  const allowed = transitions[current] ?? [];
  if (next === 'CANCELLED' && current === 'PREPARING') {
    return allowed.includes(next) && (role === 'BRANCH_MANAGER' || role === 'SUPER_ADMIN');
  }
  return allowed.includes(next);
}
```

## 5. Service Methods

### 5.1 `createOrder(branchId, tableId, items, waiterId?)` — **Inside `$transaction`**

```
BEGIN TRANSACTION
  ├── SELECT Table (validate exists + belongs to branchId)
  ├── LOOP for each item in items:
  │     ├── SELECT MenuItem + ingredients + inventory
  │     ├── Check menuItem.isAvailable
  │     ├── LOOP for each ingredient:
  │     │     ├── Check quantityInStock >= required
  │     │     └── UPDATE inventoryItem SET quantityInStock -= required
  │     └── Calculate item total + append to orderItemsData
  ├── INSERT Order + OrderItems
  ├── UPDATE Table SET status = OCCUPIED
  └── COMMIT
```

**Key design decisions:**
- Check + decrement per ingredient in same loop iteration (avoids TOCTOU window)
- All or nothing: any failure rolls back entire transaction
- **Concurrency tested** via `Promise.all` with 2 simultaneous orders for limited stock

### 5.2 `listOrders(branchId, statusFilter?)`
- Simple query with optional status filter
- Indexed on `[branchId, status]`

### 5.3 `getOrder(id, branchId)`
- Include items with menu item details

### 5.4 `updateOrderStatus(id, newStatus, role, branchId)`
- Fetch order
- `isValidTransition(currentStatus, newStatus, role)` → 422 if invalid
- Update status
- If PAID → no further action (payment is out of scope)
- Return updated order

### 5.5 `addItemsToOrder(orderId, items, branchId)` — **Inside `$transaction`**
- Reuses same stock-check + deduction logic as `createOrder`
- Validate order exists and is not PAID/CANCELLED
- Append items, recalculate totalAmount

### 5.6 `cancelOrder(id, branchId, role)` — **Inside `$transaction`**
```
BEGIN TRANSACTION
  ├── SELECT Order + items + their ingredients
  ├── isValidTransition(current, CANCELLED, role) → 422 if invalid
  ├── LOOP for each order item:
  │     ├── LOOP for each ingredient:
  │     │     └── UPDATE inventoryItem SET quantityInStock += required (restock)
  ├── UPDATE Order SET status = CANCELLED
  └── COMMIT
```

## 6. Business Rules

| Rule | Implementation |
|------|----------------|
| Inventory deduction atomic with order creation | `prisma.$transaction()` |
| Race condition protection | PostgreSQL row-level locking via transaction |
| State machine enforced in single point | `isValidTransition()` only |
| Kitchen staff can only set PREPARING→READY | `updateOrderStatus` validates role |
| Manager can cancel PREPARING orders | `isValidTransition` allows with MANAGER role |
| Cannot modify order after PAID | Status check at start of mutation |
| Restock inventory on cancellation | Compensating transaction in `cancelOrder` |

## 7. Error Scenarios

| Scenario | Code | Message |
|----------|------|---------|
| Table not found or belongs to other branch | 404 | "Table not found" |
| Menu item unavailable | 400 | "Item {name} is currently unavailable" |
| Insufficient stock | 409 | "Insufficient stock: {itemName}" |
| Invalid status transition | 422 | "Cannot transition from {current} to {next}" |
| Order not found | 404 | "Order not found" |
| Cannot cancel PAID order | 422 | "Cannot cancel an order that is already PAID" |
| Concurrency: 2 orders for same limited stock | Only 1 succeeds (409 for other) | "Insufficient stock: {itemName}" |

## 8. Required Tests (Critical — highest priority)

| Test | Type | What it proves |
|------|------|----------------|
| Create order with valid data → 201 + stock deducted | Integration | Happy path |
| Concurrent orders for same limited stock (Promise.all) → 1 success, 1 failure | Integration | Race condition protection |
| Order fails mid-transaction → full rollback (no partial stock deduction) | Integration | Atomicity |
| Invalid status transition → 422 | Unit | State machine |
| Every valid transition works | Unit | State machine completeness |
| Cancel order → stock restored | Integration | Compensating transaction |
| Add items to existing order → stock deducted | Integration | Modularity |
| Kitchen can only set PREPARING→READY | Integration | Role enforcement |
| Waiter cannot cancel PREPARING order | Integration | Role enforcement |
