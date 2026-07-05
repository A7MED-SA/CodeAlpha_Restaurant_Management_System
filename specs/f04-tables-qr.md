# Spec F04: Tables & QR Management (Admin Panel)

## 1. Dependencies
- Backend Phase 4 (Tables & QR) complete
- Backend endpoints: `GET/POST /tables`, `GET /tables/:id/qrcode`, `PUT /tables/:id`, `PATCH /tables/:id/status`
- Spec F01 (Auth Shell) complete

## 2. Pages

| Page | Route | Roles |
|------|-------|-------|
| Tables | `/tables` | WAITER, BRANCH_MANAGER, SUPER_ADMIN |

## 3. Tables Page

### Components
```typescript
// pages/Tables.tsx
```

### 3.1 Table Map (Grid View)
```typescript
// components/TableMap.tsx
```
- Visual grid of tables, each as a colored card
- **Color coding:**
  - `AVAILABLE` → green background
  - `OCCUPIED` → red background
  - `RESERVED` → yellow background
- Each card shows: table number, capacity, status text
- Click on card → opens action panel (details + status change)

### 3.2 Table Management Sidebar/Modal
- **Add Table** button → modal with `tableNumber` and `capacity`
- **Edit Table** → update number/capacity
- **Print QR** → opens `GET /tables/:id/qrcode` in new tab → auto-triggers `window.print()`
- **Change Status** dropdown → shows only valid transitions

### 3.3 Status Change UX
- `AVAILABLE` → `OCCUPIED` (waiter seats new customers)
- `OCCUPIED` → `AVAILABLE` only if no active orders (check error from backend)
- If backend returns 400 for invalid transition → show clear error message

## 4. React Query
```typescript
// Queries
useQuery(['tables', branchId], () => fetchTables(branchId), {
  refetchInterval: 10_000  // Poll every 10s (until Socket.io is integrated)
})

// Mutations
useMutation(createTable)
useMutation(updateTable)
useMutation(updateTableStatus)
```

## 5. Error Handling

| Scenario | UX |
|----------|-----|
| Set OCCUPIED→AVAILABLE with active order | Toast: "Cannot set table to Available — there are active orders" |
| Duplicate table number | Toast: "Table number already exists" |
| QR generation fails | Toast: "Failed to generate QR code" |

## 6. Required Tests

| Test | Description |
|------|-------------|
| Table map renders with correct colors per status | Vitest + RTL |
| Click table card opens action panel | Vitest + RTL |
| Add table form submits correctly | Vitest + RTL |
| Print QR opens new tab | Vitest + RTL (window.open mock) |
| Error toast on invalid status change | Vitest + RTL |
