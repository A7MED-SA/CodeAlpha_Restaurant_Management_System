# Spec 08: Reports Module

## 1. Dependencies
- Phase 5 (Orders) complete — orders data exists for aggregation
- Phase 3 (Inventory) for stock alerts

## 2. Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/v1/reports/daily-sales` | JWT | BRANCH_MANAGER, SUPER_ADMIN | Daily sales total + breakdown |
| GET | `/api/v1/reports/top-items` | JWT | BRANCH_MANAGER, SUPER_ADMIN | Top selling items (by quantity) |
| GET | `/api/v1/reports/stock-alerts` | JWT | BRANCH_MANAGER, SUPER_ADMIN | Low stock alerts |
| GET | `/api/v1/reports/branches-comparison` | JWT | SUPER_ADMIN | Cross-branch comparison |

## 3. Query Parameters

| Endpoint | Parameters |
|----------|------------|
| `/daily-sales` | `?branchId=&date=YYYY-MM-DD` (date optional, defaults to today) |
| `/top-items` | `?branchId=&range=7d` (range: `7d`, `30d`, `90d`) |
| `/stock-alerts` | `?branchId=` |
| `/branches-comparison` | `?startDate=&endDate=` (no branchId — SUPER_ADMIN sees all) |

## 4. Service Methods

### 4.1 `getDailySales(branchId, date?)`
```typescript
// Aggregate on Order where status = PAID AND date matches
const result = await prisma.order.aggregate({
  where: {
    branchId,
    status: 'PAID',
    createdAt: {
      gte: startOfDay,
      lt: endOfDay
    }
  },
  _sum: { totalAmount: true },
  _count: true
});
```
Return: `{ totalSales, orderCount, averageOrderValue }`

### 4.2 `getTopItems(branchId, range)`
```typescript
// Group OrderItems by menuItemId, sum quantities
const result = await prisma.orderItem.groupBy({
  by: ['menuItemId'],
  where: {
    order: {
      branchId,
      status: 'PAID',
      createdAt: { gte: startDate }
    }
  },
  _sum: { quantity: true },
  orderBy: { _sum: { quantity: 'desc' } },
  take: 10
});
```
Return: `[{ menuItemId, menuItemName, totalQuantitySold, totalRevenue }]`

### 4.3 `getStockAlerts(branchId)`
```typescript
// Find InventoryItem where quantityInStock < reorderThreshold
const items = await prisma.inventoryItem.findMany({
  where: {
    branchId,
    quantityInStock: { lt: prisma.inventoryItem.reorderThreshold }
  }
});
```
Return: `[{ id, itemName, quantityInStock, reorderThreshold }]`

### 4.4 `getBranchesComparison(startDate, endDate)`
```typescript
// For each active branch, aggregate sales + order count
const branches = await prisma.branch.findMany({
  where: { isActive: true },
  include: {
    orders: {
      where: {
        status: 'PAID',
        createdAt: { gte: startDate, lte: endDate }
      },
      select: { totalAmount: true }
    }
  }
});
```
Return: `[{ branchName, totalSales, orderCount }]`

## 5. Business Rules

| Rule | Implementation |
|------|----------------|
| Reports are read-only | No write operations in service |
| SUPER_ADMIN sees all branches for comparison | No branchScope filter for `branches-comparison` |
| BRANCH_MANAGER sees only their branch | branchScope middleware enforces |
| Stock alerts based on `quantityInStock < reorderThreshold` | Direct DB comparison |
| "No data" state when no orders exist | Return empty arrays with `totalSales: 0` rather than 404 |

## 6. Error Scenarios

| Scenario | Code | Message |
|----------|------|---------|
| Invalid date format | 400 | "Invalid date format. Use YYYY-MM-DD" |
| BRANCH_MANAGER hits branches-comparison | 403 | "Insufficient permissions" |
| Branch not found | 404 | "Branch not found" |

## 7. Required Tests

| Test | Type |
|------|------|
| Daily sales with no orders → returns 0 values (not 404) | Integration |
| Daily sales with PAID orders → correct sum | Integration |
| Top items sorted by quantity descending | Integration |
| Stock alerts shows items below threshold | Integration |
| BRANCH_MANAGER cannot access branches-comparison → 403 | Integration |
