# Spec 02: Branches & Users Module

## 1. Dependencies
- Phase 1 (Auth) complete
- `auth`, `authorize`, `branchScope` middlewares exist

## 2. Endpoints — Branches

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| POST | `/api/v1/branches` | Bearer JWT | SUPER_ADMIN | Create branch |
| GET | `/api/v1/branches` | Bearer JWT | SUPER_ADMIN | List all branches |
| GET | `/api/v1/branches/:id/summary` | Bearer JWT | SUPER_ADMIN, BRANCH_MANAGER | Branch performance summary |
| PUT | `/api/v1/branches/:id` | Bearer JWT | SUPER_ADMIN | Update branch |
| PATCH | `/api/v1/branches/:id/toggle-active` | Bearer JWT | SUPER_ADMIN | Enable/disable branch |

## 3. Endpoints — Users (within branch context)

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/v1/users` | Bearer JWT | SUPER_ADMIN, BRANCH_MANAGER | List users (scoped to branch) |
| GET | `/api/v1/users/:id` | Bearer JWT | SUPER_ADMIN, BRANCH_MANAGER | Get user details |
| PUT | `/api/v1/users/:id` | Bearer JWT | SUPER_ADMIN, BRANCH_MANAGER | Update user |
| DELETE | `/api/v1/users/:id` | Bearer JWT | SUPER_ADMIN, BRANCH_MANAGER | Deactivate user |

## 4. Zod Schemas

```typescript
// createBranchSchema
body: {
  name: string().min(2),
  address: string().min(5),
  phone: string().min(7)
}

// updateBranchSchema
body: {
  name: string().min(2).optional(),
  address: string().min(5).optional(),
  phone: string().min(7).optional()
}

// toggleBranchSchema
params: { id: string().uuid() }

// createUserSchema  (admin creates staff)
body: {
  name: string().min(2),
  email: string().email(),
  password: string().min(8),
  role: enum([BRANCH_MANAGER, WAITER, KITCHEN]),
  branchId: string().uuid()
}
```

## 5. Service Methods

### 5.1 Branches
| Method | Logic |
|--------|-------|
| `createBranch(data)` | Create branch, return branch |
| `listBranches()` | List all active branches (no pagination for now) |
| `getBranchSummary(id)` | Aggregate: active orders count, today's sales total (PAID), order count |
| `updateBranch(id, data)` | Update branch fields |
| `toggleBranchActive(id)` | Check for active orders before deactivation; if active orders exist → return `requiresConfirmation: true` |

### 5.2 Users
| Method | Logic |
|--------|-------|
| `listUsers(branchId)` | List users belonging to branch |
| `getUser(id)` | Get user by id, check branch scope |
| `updateUser(id, data, requesterRole)` | Prevent escalation: BRANCH_MANAGER cannot assign role higher than themselves |
| `deactivateUser(id)` | Soft deactivate (delete or isActive flag). Prevent self-deactivation. |

## 6. Business Rules

| Rule | Implementation |
|------|----------------|
| BRANCH_MANAGER cannot create users with SUPER_ADMIN or another BRANCH_MANAGER role | Check in service |
| Cannot deactivate self | Check `req.user.id !== params.id` |
| Branch summary is read-only for BRANCH_MANAGER (own branch only) | branchScope enforces `branchId` |
| Deactivate branch with active orders → requires confirmation | Return `requiresConfirmation` flag; second call with `force: true` proceeds |
| SUPER_ADMIN sees all branches, BRANCH_MANAGER sees only summary of own branch | authorize middleware + branchScope |

## 7. Error Scenarios

| Scenario | Code | Message |
|----------|------|---------|
| Create branch with duplicate name (same address) | 409 | "Branch already exists" |
| Toggle deactivate with active orders | 409 | "Branch has active orders. Confirm to proceed." |
| BRANCH_MANAGER creates SUPER_ADMIN | 403 | "Cannot assign a role higher than your own" |
| Delete self | 400 | "Cannot deactivate yourself" |
| User not found in branch | 404 | "User not found" |

## 8. Required Tests

| Test | Type |
|------|------|
| SUPER_ADMIN creates branch → 201 | Integration |
| BRANCH_MANAGER fails to create branch → 403 | Integration |
| BRANCH_MANAGER views own branch summary → 200 | Integration |
| BRANCH_MANAGER views another branch summary → 403 | Integration |
| Deactivate branch with active orders → requiresConfirmation | Integration |
| BRANCH_MANAGER creates user with MANAGER role → 403 | Integration |
