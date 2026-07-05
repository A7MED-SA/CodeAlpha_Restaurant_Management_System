# Spec 04: Tables & QR Code Module

## 1. Dependencies
- Phase 3 (Inventory & Menu) complete
- `branchScope` middleware
- `qrcode` npm package installed

## 2. Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/v1/tables` | JWT | WAITER, BRANCH_MANAGER, SUPER_ADMIN | List tables for branch |
| POST | `/api/v1/tables` | JWT | BRANCH_MANAGER, SUPER_ADMIN | Add table (auto-generates qrToken) |
| GET | `/api/v1/tables/:id/qrcode` | JWT | BRANCH_MANAGER, WAITER, SUPER_ADMIN | Download QR image (PNG) |
| PUT | `/api/v1/tables/:id` | JWT | BRANCH_MANAGER, SUPER_ADMIN | Update table details |
| PATCH | `/api/v1/tables/:id/status` | JWT | WAITER, BRANCH_MANAGER, SUPER_ADMIN | Update table status |

## 3. Zod Schemas

```typescript
// createTableSchema
body: {
  tableNumber: number().int().positive(),
  capacity: number().int().positive().max(20)
}

// updateTableSchema
body: {
  tableNumber: number().int().positive().optional(),
  capacity: number().int().positive().max(20).optional()
}

// updateTableStatusSchema
params: { id: string().uuid() },
body: {
  status: enum(["AVAILABLE", "OCCUPIED", "RESERVED"])
}
```

## 4. Service Methods

| Method | Logic |
|--------|-------|
| `listTables(branchId)` | All tables for branch with status |
| `createTable(data, branchId)` | Create table; `qrToken` auto-generated via Prisma `@default(uuid())` |
| `getQRCode(id, branchId)` | Generate QR image pointing to `${CUSTOMER_MENU_APP_URL}/menu/${qrToken}` |
| `updateTable(id, data, branchId)` | Update table number/capacity; validate unique `[branchId, tableNumber]` |
| `updateStatus(id, status, branchId)` | Prevent OCCUPIED→AVAILABLE if active order exists (not PAID/CANCELLED) |

## 5. QR Code Generation

```typescript
// utils/qrGenerator.ts
import QRCode from 'qrcode';

async function generateTableQR(qrToken: string): Promise<Buffer> {
  const publicMenuUrl = `${process.env.CUSTOMER_MENU_APP_URL}/menu/${qrToken}`;
  return await QRCode.toBuffer(publicMenuUrl, { type: 'png', width: 400 });
}
```

## 6. Business Rules

| Rule | Implementation |
|------|----------------|
| Unique `[branchId, tableNumber]` per branch | Prisma `@@unique([branchId, tableNumber])` |
| qrToken auto-generated (UUID v4) | Prisma `@default(uuid())` |
| Cannot set table to AVAILABLE if active order exists | Check `Order` with `tableId` and status not in `[PAID, CANCELLED]` |
| Table status can be set to RESERVED independently of orders | Update without order check |

## 7. Error Scenarios

| Scenario | Code | Message |
|----------|------|---------|
| Duplicate table number in branch | 409 | "Table number {n} already exists in this branch" |
| Set AVAILABLE with active order | 400 | "Cannot set table to AVAILABLE; there are active orders for this table" |
| Table not found in branch | 404 | "Table not found" |

## 8. Required Tests

| Test | Type |
|------|------|
| Create table → 201 + qrToken generated | Integration |
| Duplicate table number in same branch → 409 | Integration |
| GET /tables/:id/qrcode → returns PNG buffer | Integration |
| Set table OCCUPIED→AVAILABLE with active order → 400 | Integration |
| Set table OCCUPIED→AVAILABLE after order PAID → 200 | Integration |

## 9. Public Menu Integration
- `GET /api/v1/menu/public/:qrToken` is implemented in spec 03
- Table's `qrToken` links to frontend URL: `${CUSTOMER_MENU_APP_URL}/menu/${qrToken}`
- Frontend calls `GET /api/v1/menu/public/:qrToken` to get the menu
- Rate limiting on this endpoint: more lenient than auth endpoints, but prevents scraping
