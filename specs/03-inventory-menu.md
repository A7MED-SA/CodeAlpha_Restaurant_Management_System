# Spec 03: Inventory & Menu Module

## 1. Dependencies
- Phase 2 (Branches & Users) complete
- `branchScope` middleware working
- `authorize` middleware working

## 2. Endpoints — Inventory

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/v1/inventory` | JWT | BRANCH_MANAGER, SUPER_ADMIN | List inventory (scoped to branch) |
| POST | `/api/v1/inventory` | JWT | BRANCH_MANAGER, SUPER_ADMIN | Add inventory item |
| PUT | `/api/v1/inventory/:id` | JWT | BRANCH_MANAGER, SUPER_ADMIN | Update/restock item |
| GET | `/api/v1/inventory/alerts` | JWT | BRANCH_MANAGER, SUPER_ADMIN | Items below reorder threshold |

## 3. Endpoints — Menu

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/v1/menu` | JWT | All staff roles | View branch menu |
| GET | `/api/v1/menu/public/:qrToken` | None | Public | View menu via QR (no auth) |
| POST | `/api/v1/menu` | JWT | BRANCH_MANAGER, SUPER_ADMIN | Add menu item with ingredients |
| PUT | `/api/v1/menu/:id` | JWT | BRANCH_MANAGER, SUPER_ADMIN | Update menu item |
| DELETE | `/api/v1/menu/:id` | JWT | BRANCH_MANAGER, SUPER_ADMIN | Soft-delete menu item |

## 4. Zod Schemas

```typescript
// createInventoryItemSchema
body: {
  itemName: string().min(2),
  unit: string().min(1),           // e.g. "kg", "piece", "liter"
  quantityInStock: number().nonnegative(),
  reorderThreshold: number().nonnegative(),
  supplier: string().optional()
}

// updateInventorySchema
body: {
  quantityInStock: number().nonnegative().optional(),
  reorderThreshold: number().nonnegative().optional(),
  itemName: string().min(2).optional(),
  unit: string().min(1).optional(),
  supplier: string().optional()
}

// createMenuItemSchema
body: {
  name: string().min(2),
  description: string().max(500).optional(),
  price: number().positive(),
  category: string().min(2),
  imageUrl: string().url().optional(),
  ingredients: array({
    inventoryItemId: string().uuid(),
    quantityUsed: number().positive()
  }).min(1)
}

// updateMenuItemSchema
body: {
  name: string().min(2).optional(),
  description: string().max(500).optional(),
  price: number().positive().optional(),
  category: string().min(2).optional(),
  isAvailable: boolean().optional(),
  imageUrl: string().url().optional(),
  ingredients: array({
    inventoryItemId: string().uuid(),
    quantityUsed: number().positive()
  }).optional()
}
```

## 5. Service Methods

### 5.1 Inventory
| Method | Logic |
|--------|-------|
| `listInventory(branchId)` | Return all inventory items for branch |
| `createItem(data, branchId)` | Create inventory item with branchId |
| `updateItem(id, data, branchId)` | Update item fields; can restock via `quantityInStock` |
| `getLowStockAlerts(branchId)` | Find items where `quantityInStock < reorderThreshold` |

### 5.2 Menu
| Method | Logic |
|--------|-------|
| `listMenu(branchId)` | Return all menu items with ingredients for branch |
| `getPublicMenu(qrToken)` | Lookup table by qrToken, get branchId, return branch menu |
| `createItem(data, branchId)` | Create menu item + ingredient links; validate all `inventoryItemId` belong to same branchId |
| `updateItem(id, data, branchId)` | Update menu item; re-validate ingredient branch scoping |
| `deleteItem(id, branchId)` | Soft delete: set `isAvailable = false` (if orders reference this item → prevent hard delete) |

## 6. Business Rules

| Rule | Implementation |
|------|----------------|
| Menu item ingredients must reference inventory items from same branch | Validate in service: `SELECT inventoryItem WHERE id IN (...) AND branchId = :branchId` |
| Cannot hard-delete menu item with existing orders | Check before DELETE; use soft-delete (isAvailable = false) instead |
| Public menu endpoint returns only `isAvailable: true` items | Filter in query |
| Public menu endpoint has rate limiting | Different rate limit config for unauthenticated routes |
| Inventory alert: quantityInStock < reorderThreshold | Both real-time check after deduction (Phase 7) + cron job (Phase 8) |

## 7. Error Scenarios

| Scenario | Code | Message |
|----------|------|---------|
| Ingredient inventory item not found in branch | 400 | "Inventory item {id} not found in this branch" |
| Menu item has associated orders (hard delete) | 400 | "Cannot delete menu item with existing orders. Use soft delete." |
| Invalid qrToken | 404 | "Table not found" |
| Duplicate menu item name in same branch | 409 | "Menu item already exists in this branch" |

## 8. Required Tests

| Test | Type |
|------|------|
| Create inventory item → 201 | Integration |
| Create menu item with valid ingredients → 201 | Integration |
| Create menu item with ingredient from different branch → 400 | Integration |
| Public menu with valid qrToken → 200 + menu data | Integration |
| Public menu with invalid qrToken → 404 | Integration |
| Soft-delete menu item → isAvailable = false | Integration |
