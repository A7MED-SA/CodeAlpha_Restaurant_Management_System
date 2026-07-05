# Spec F02: Branches & Users Screens (Admin Panel)

## 1. Dependencies
- Backend Phase 2 (Branches & Users) complete
- Backend endpoints: `GET/POST /branches`, `GET /branches/:id/summary`, `PUT /branches/:id`, `GET/POST/PUT /users`
- Spec F01 (Auth Shell) complete

## 2. Pages

| Page | Route | Roles | Description |
|------|-------|-------|-------------|
| Branches Overview | `/branches` | SUPER_ADMIN | Table of all branches + create/edit |
| Users Management | `/users` | SUPER_ADMIN, BRANCH_MANAGER | Staff list + add/edit/deactivate |

## 3. BranchesOverview Page

### Components
```typescript
// pages/BranchesOverview.tsx
```

**Sections:**
- **Branch Table:** columns: Name, Address, Phone, Status (Active/Inactive), Actions
- **Create Branch Button:** opens modal form
- **Edit Branch:** inline or modal edit
- **Toggle Active:** with confirmation modal if branch has active orders

### React Query
```typescript
// Queries
useQuery(['branches'], fetchBranches)          // GET /branches
useQuery(['branch', id], () => fetchBranchSummary(id))  // GET /branches/:id/summary

// Mutations
useMutation(createBranch)     // POST /branches
useMutation(updateBranch)     // PUT /branches/:id
useMutation(toggleBranch)     // PATCH /branches/:id/toggle-active
```

### Deactivation Modal Flow
1. User clicks "Deactivate"
2. `PATCH /branches/:id/toggle-active` called
3. If backend returns `requiresConfirmation: true` → show confirmation modal
4. User confirms → second call with `force: true`

## 4. UsersManagement Page

### Components
```typescript
// pages/UsersManagement.tsx
```

**Sections:**
- **User Table:** columns: Name, Email, Role, Branch, Actions
- **Add User Button:** opens modal form
- **Role-based form restrictions:** 
  - SUPER_ADMIN sees all role options (BRANCH_MANAGER, WAITER, KITCHEN)
  - BRANCH_MANAGER sees only WAITER, KITCHEN
- **Branch field:** pre-filled for BRANCH_MANAGER (their own branch), selectable for SUPER_ADMIN

### React Query
```typescript
useQuery(['users', branchId], () => fetchUsers(branchId))
useMutation(createUser)
useMutation(updateUser)
useMutation(deactivateUser)
```

## 5. Zod Schemas (shared-types)
```typescript
// Create branch form validation
const createBranchFormSchema = z.object({
  name: z.string().min(2),
  address: z.string().min(5),
  phone: z.string().min(7)
});

// Create user form validation
const createUserFormSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['BRANCH_MANAGER', 'WAITER', 'KITCHEN']),
  branchId: z.string().uuid()
});
```

## 6. Required Tests

| Test | Description |
|------|-------------|
| Render branches table with data | Vitest + MSW mock |
| Create branch modal → submit → success | Vitest + RTL |
| Deactivate branch with confirmation | Vitest + RTL |
| User list shows correct branch scope | Vitest + RTL |
| BRANCH_MANAGER cannot create MANAGER role (dropdown limited) | Vitest + RTL |
