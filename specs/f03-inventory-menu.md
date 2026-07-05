# Spec F03: Inventory & Menu Management (Admin Panel)

## 1. Dependencies
- Backend Phase 3 (Inventory & Menu) complete
- Backend endpoints: `GET/POST/PUT /inventory`, `GET/POST/PUT/DELETE /menu`
- Spec F01 (Auth Shell) complete

## 2. Pages

| Page | Route | Roles |
|------|-------|-------|
| Inventory | `/inventory` | BRANCH_MANAGER, SUPER_ADMIN |
| Menu Management | `/menu` | BRANCH_MANAGER, SUPER_ADMIN |

## 3. Inventory Page

### Components
```typescript
// pages/Inventory.tsx
```

**Table columns:** Item Name, Unit, Quantity In Stock, Reorder Threshold, Supplier, Last Restocked, Actions

**Visual States:**
- Row highlighted **red** when `quantityInStock < reorderThreshold`
- Row highlighted **yellow** when `quantityInStock <= reorderThreshold * 1.5` (approaching threshold)

**Actions:**
- **Restock button:** opens modal with quantity field → `PUT /inventory/:id`
- **Edit:** inline or modal

### React Query
```typescript
useQuery(['inventory', branchId], () => fetchInventory(branchId))
useMutation(createInventoryItem)
useMutation(updateInventoryItem)
```

## 4. Menu Management Page

### Components
```typescript
// pages/MenuManagement.tsx
```

**Sections:**
- **Menu Item Table:** columns: Name, Category, Price, Available, Images, Actions
- **Category filter tabs** at top
- **Add Item Button:** opens modal form

### Add/Edit Menu Item Form
```
Fields:
├── Name (text, required)
├── Description (textarea, optional)
├── Price (number, required)
├── Category (dropdown: predefined categories like "Appetizers", "Main Course", "Desserts", "Drinks")
├── Image URL (text, optional)
├── Is Available (toggle, default: true)
└── Ingredients (dynamic list):
    ├── Dropdown: select InventoryItem (fetched via useQuery)
    └── Quantity Used (number, required)
    └── [Add Ingredient] button
    └── [Remove] button per ingredient row
```

**Important UX:** When adding an ingredient dropdown, fetch `GET /inventory?branchId=` to populate the options. The dropdown shows `itemName (unit)` format.

### React Query
```typescript
// Queries
useQuery(['menu', branchId], () => fetchMenu(branchId))
useQuery(['inventory', branchId], () => fetchInventoryItemNames(branchId)) // for dropdown

// Mutations
useMutation(createMenuItem)
useMutation(updateMenuItem)
useMutation(toggleAvailability)   // PUT /menu/:id { isAvailable: false }
```

### Soft Delete UX
- **Hide button** (`isAvailable = false`) — visually distinct, with tooltip "Hide from menu"
- **Delete button** — only shown if item has **no** associated orders (checked via separate API or disabled state)
- Both actions should have clear labels to differentiate them (not just icons)

## 5. Zod Schemas (shared-types)
```typescript
const menuItemFormSchema = z.object({
  name: z.string().min(2),
  description: z.string().max(500).optional(),
  price: z.number().positive(),
  category: z.string().min(2),
  imageUrl: z.string().url().optional(),
  ingredients: z.array(z.object({
    inventoryItemId: z.string().uuid(),
    quantityUsed: z.number().positive()
  })).min(1)
});
```

## 6. Required Tests

| Test | Description |
|------|-------------|
| Inventory table shows all items | Vitest + MSW mock |
| Low-stock items highlighted red | Vitest + RTL |
| Create menu item form with ingredient dropdown | Vitest + RTL |
| Toggle availability updates UI | Vitest + RTL |
| Form validation catches missing fields | Vitest + RTL |
