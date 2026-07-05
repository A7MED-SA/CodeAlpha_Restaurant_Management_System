# Audit & Fix Plan

## Findings Summary

### A. Error Handling Gap (11 mutations × 7 pages)
Most `useMutation` calls lack `onError` — backend errors silently swallowed.

| Page | Mutations | Has onError? |
|---|---|---|
| Tables | create, update, status | ❌ all 3 |
| OrdersBoard | status, cancel | ❌ all 2 |
| KitchenDisplay | status | ❌ |
| Inventory | create, update, restock | ❌ all 3 |
| Menu | create, update, toggle, delete | ❌ all 4 |
| Branches | create, update, toggle | ❌ all 3 |
| Reservations | create (✅), cancel (❌) | 1 fix needed |
| Users | create, update, deactivate | ❌ all 3 |

### B. SUPER_ADMIN Branch Isolation Failure
- SUPER_ADMIN has `branchId = null` → `req.branchId` is `undefined`
- Compound unique keys (e.g. `branchId_tableNumber`) crash with Prisma error
- All create forms (Table, MenuItem, Inventory, Order, Reservation) lack `branchId` field
- **Root cause**: No branch selector for SUPER_ADMIN → no `?branchId=` in API calls

### C. UI Permission Leaks
- Tables page: "Add Table", "Edit" buttons visible to WAITER (no permission check)
- Similar leaks likely in other pages (Audit needed per page)

### D. Missing Seed Data
- No demo data for project walkthrough

---

## Implementation Plan

### Phase 1: Error Handling (Toast System + onError)

**1a. Create `ui/Toast.tsx`** — reusable toast component
- auto-dismiss after 5s
- types: `success`, `error`, `info`
- export `showToast(msg, type)` from context/custom hook

**1b. Add `toastStore` (zustand-free, just React context)**
- or simpler: export a global `toastEmitter` pattern
- actually simplest: add a `Toast` component + `useToast` hook + `ToastProvider`

**1c. Add `onError` to every mutation**
Each mutation shows: `showToast(errMsg, "error")`
Extract message from: `error?.response?.data?.message ?? "Something went wrong"`

### Phase 2: Branch Selector for SUPER_ADMIN

**2a. Add branch fetch + selector in sidebar/header**
- SUPER_ADMIN sees branch dropdown with first branch pre-selected
- Selection persists in localStorage
- Non-admin roles don't see the selector (their branchId comes from JWT)

**2b. Add `branchId` to apiClient interceptor**
- Read from localStorage (for SUPER_ADMIN) or skip
- Append as `?branchId=` to all GET requests
- For POST/PUT, include in request body or as query param
- The `branchScope` middleware handles it

**2c. Update create schemas (backend)**
- Ensure DB compound keys work when branchId is provided

### Phase 3: UI Permission Gates

**3a. Create `<RoleGuard>` component**
```tsx
function RoleGuard({ roles, children, fallback = null }) {
  const { user } = useAuth();
  return roles.includes(user?.role) ? children : fallback;
}
```

**3b. Gate all action buttons**
- Tables: "Add Table" → SUPER_ADMIN, BRANCH_MANAGER only
- Tables: "Edit" → SUPER_ADMIN, BRANCH_MANAGER only
- Tables: status transitions → WAITER can change (UC-11), so keep visible
- Other pages: audit each action button

### Phase 4: Seed Data

**4a. Create `prisma/seed.demo.ts`**
- 1 branch
- 2 users (SUPER_ADMIN + WAITER)
- 5 tables
- 5 inventory items
- 8 menu items (with ingredients)
- 3 sample orders
- 2 reservations
- Uses `prisma.$transaction` and `upsert` for idempotency

**4b. Add npm script**
```json
"prisma:seed:demo": "tsx prisma/seed.demo.ts"
```

### Phase 5: Verification
- Run `tsc --noEmit` on both projects
- Run backend tests
- Run admin-panel tests
- Manual: login as SUPER_ADMIN, verify branch selector works
- Manual: login as WAITER, verify only Tables/Orders/Reservations visible
- Manual: login as KITCHEN, verify only Kitchen visible
