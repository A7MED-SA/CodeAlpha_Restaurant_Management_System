# Spec F05: Orders — The Core (Admin Panel)

**Most complex frontend module.** Covers order creation, Kanban board, kitchen display, and Socket.io real-time integration.

## 1. Dependencies
- Backend Phase 5 (Orders) complete
- Backend Phase 7 (Socket.io) complete (for part 2)
- Spec F01 (Auth Shell) complete
- Spec F04 (Tables) complete

## 2. Pages

| Page | Route | Roles |
|------|-------|-------|
| Orders Board | `/orders` | WAITER, BRANCH_MANAGER, SUPER_ADMIN |
| Kitchen Display | `/kitchen` | KITCHEN, BRANCH_MANAGER, SUPER_ADMIN |

## 3. OrderForm (Modal)

```typescript
// components/OrderForm.tsx
```
Opened from Tables page (clicking an AVAILABLE table).

**Sections:**
- **Header:** Table number, Customer info (optional)
- **Menu browser:** Category tabs + menu items grid (fetched from `useQuery(['menu', branchId])`)
- **Cart:** `useState<CartItem[]>` — local state, no global store
  - Each item: name, quantity (+/- buttons), unit price, subtotal, optional notes
  - Total amount (computed)
- **Submit button:** calls `useMutation` → `POST /orders`
- **Error display:**
  - `400` → "Item {name} is currently unavailable"
  - `409` → "Insufficient stock: {itemName}"

### Cart State Shape
```typescript
interface CartItem {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
}
```

## 4. AddItemsModal (Add to Existing Order)

```typescript
// components/AddItemsModal.tsx
```
Similar to OrderForm but for adding items to an in-progress order.
- Fetches current order to show existing items
- Same menu browser + cart logic
- `useMutation` → `POST /orders/:id/items`

## 5. OrdersBoard Page (Kanban View)

```typescript
// pages/OrdersBoard.tsx
```

### Column Layout (Kanban)
```
┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐
│  PENDING   │  │ PREPARING  │  │   READY    │  │   SERVED   │
│            │  │            │  │            │  │            │
│ [Order 1]  │  │ [Order 2]  │  │ [Order 3]  │  │ [Order 4]  │
│ [Order 5]  │  │            │  │            │  │            │
└────────────┘  └────────────┘  └────────────┘  └────────────┘
```

### Order Card Component
```typescript
// components/OrderCard.tsx
```
Shows: table number, items list, time since order, waiter name, total amount, status badge
- Buttons per role (WAITER: mark as SERVED; KITCHEN: mark as PREPARING/READY)

### Part 1 — REST Only (Before Socket.io)
- `useQuery` with `refetchInterval: 10_000` (polling)
- Manual refresh button

### Part 2 — With Socket.io (After Backend Phase 7)
- `useOrdersSocket` hook (PRD §11.4)
- Replace `refetchInterval` with `queryClient.invalidateQueries()` on socket events
- Keep `refetchInterval: 60_000` as graceful degradation fallback

## 6. KitchenDisplay Page

```typescript
// pages/KitchenDisplay.tsx
```

**Design intentionally simple:**
- Full-screen layout, large text, no sidebar
- No prices, no financial data (Principle of Least Privilege)
- Large cards showing: Table number, items with quantities, time elapsed since order

**Ticket Card:**
```typescript
// components/KitchenTicketCard.tsx
```
- Order ID (truncated), Table Number (large), Items list (large text)
- Elapsed time (updating every minute)
- Buttons: "Start Preparing" (PENDING→PREPARING), "Ready" (PREPARING→READY)
- Each button triggers `useMutation` → `PUT /orders/:id/status`

**Real-time:**
- Listens to `order:new` event → adds ticket to top of PENDING column
- Listens to `order:statusUpdated` → moves ticket between columns

## 7. Socket.io Hook

```typescript
// hooks/useOrdersSocket.ts
// Full code in PRD §11.4

export function useOrdersSocket({ branchId, token }: UseOrdersSocketParams): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = io(import.meta.env.VITE_SOCKET_URL, {
      auth: { branchId, token },
    });

    socket.on('order:new', () => {
      queryClient.invalidateQueries({ queryKey: ['orders', branchId] });
    });
    socket.on('order:statusUpdated', () => {
      queryClient.invalidateQueries({ queryKey: ['orders', branchId] });
    });

    return () => { socket.disconnect(); };
  }, [branchId, token, queryClient]);
}
```

## 8. Cancel Order Button

- Shown on OrderCard for BRANCH_MANAGER/SUPER_ADMIN only
- Hidden for WAITER when status is PREPARING or beyond
- Confirmation modal before cancel
- `useMutation` → `DELETE /orders/:id`

## 9. React Query Setup

```typescript
// Queries
useQuery(['orders', branchId, statusFilter], () => fetchOrders(branchId, statusFilter))
useQuery(['order', orderId], () => fetchOrderDetails(orderId))

// Mutations
useMutation(createOrder, {
  onSuccess: () => {
    queryClient.invalidateQueries(['orders', branchId]);
    queryClient.invalidateQueries(['tables', branchId]);
  }
})
useMutation(updateOrderStatus, {
  onSuccess: () => queryClient.invalidateQueries(['orders', branchId])
})
useMutation(addItemsToOrder)
useMutation(cancelOrder, {
  onSuccess: () => queryClient.invalidateQueries(['orders', branchId])
})
```

## 10. Error Display (User-Friendly)

| Error | Display |
|-------|---------|
| Item unavailable | Toast: "Pizza Margherita is currently unavailable" |
| Insufficient stock | Toast: "Not enough: Chicken (only 2 portions left)" |
| Invalid status transition | Toast: "Cannot move from SERVED to PREPARING" |
| Network error | Toast: "Connection lost. Retrying..." (with refetch fallback) |

## 11. Required Tests

| Test | Description |
|------|-------------|
| OrderForm submits cart correctly | Vitest + RTL |
| 400 error from createOrder shows item name in error | Vitest + RTL |
| 409 error shows ingredient name | Vitest + RTL |
| OrdersBoard renders Kanban columns | Vitest + RTL |
| KitchenDisplay shows orders with large text, no prices | Vitest + RTL |
| Cancel button visibility depends on role | Vitest + RTL |
| Socket.io hook invalidates queries on event | Vitest (mock socket) |
