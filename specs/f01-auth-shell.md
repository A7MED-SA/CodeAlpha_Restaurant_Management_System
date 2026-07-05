# Spec F01: Auth & App Shell (Admin Panel)

## 1. Dependencies
- Backend Phase 1 (Auth) complete
- Spec F00 (Foundation) complete

## 2. Pages

| Page | Route | Auth | Role |
|------|-------|------|------|
| Login | `/login` | None | All (redirects to dashboard if already logged in) |
| Dashboard | `/dashboard` | JWT | All roles |
| Orders | `/orders` | JWT | WAITER, BRANCH_MANAGER, SUPER_ADMIN |
| Kitchen | `/kitchen` | JWT | KITCHEN, BRANCH_MANAGER, SUPER_ADMIN |
| Tables | `/tables` | JWT | WAITER, BRANCH_MANAGER, SUPER_ADMIN |
| Menu | `/menu` | JWT | BRANCH_MANAGER, SUPER_ADMIN |
| Inventory | `/inventory` | JWT | BRANCH_MANAGER, SUPER_ADMIN |
| Reports | `/reports` | JWT | BRANCH_MANAGER, SUPER_ADMIN |
| Branches | `/branches` | JWT | SUPER_ADMIN only |
| Users | `/users` | JWT | BRANCH_MANAGER, SUPER_ADMIN |
| Reservations | `/reservations` | JWT | WAITER, BRANCH_MANAGER, SUPER_ADMIN |
| Unauthorized | `/unauthorized` | None | All |

## 3. Login Page

```typescript
// pages/Login.tsx
```
- Form fields: email, password
- Zod validation via `shared-types` (before submit)
- On success: store `accessToken` in `localStorage`, redirect to role-based default page
- On error: show generic "Invalid email or password" (matching backend's generic message)
- Loading state: disable button, show spinner

## 4. Auth Context

```typescript
// hooks/useAuth.ts
interface AuthContext {
  user: { id: string; role: UserRole; branchId?: string; name: string } | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}
```

- Decode JWT on app load to restore session
- `logout()` clears `localStorage` + calls refresh token revoke endpoint
- Wrapped in Context API (not Redux/Zustand)

## 5. Protected Route Component (PRD §11.6)

```tsx
// routes/ProtectedRoute.tsx
interface Props {
  allowedRoles: UserRole[];
}
```

- If no user → redirect to `/login`
- If role not in `allowedRoles` → redirect to `/unauthorized`
- Otherwise → render `<Outlet />`

## 6. Layout & Sidebar

```tsx
// components/Layout/AppLayout.tsx
```
- Sidebar with navigation links filtered by `role`
- Header with user name + logout button
- Content area renders child routes

### Sidebar Items Per Role

| Route | SUPER_ADMIN | BRANCH_MANAGER | WAITER | KITCHEN |
|-------|-------------|----------------|--------|---------|
| Dashboard | ✓ | ✓ | ✓ | ✓ |
| Orders | ✓ | ✓ | ✓ | — |
| Kitchen | ✓ | ✓ | — | ✓ |
| Tables | ✓ | ✓ | ✓ | — |
| Menu Management | ✓ | ✓ | — | — |
| Inventory | ✓ | ✓ | — | — |
| Reports | ✓ | ✓ | — | — |
| Branches | ✓ | — | — | — |
| Users | ✓ | ✓ | — | — |
| Reservations | ✓ | ✓ | ✓ | — |

## 7. Role-Based Default Landing

| Role | Default Page After Login |
|------|-------------------------|
| SUPER_ADMIN | `/dashboard` |
| BRANCH_MANAGER | `/dashboard` |
| WAITER | `/tables` |
| KITCHEN | `/kitchen` |

## 8. Required Components

| Component | File | Purpose |
|-----------|------|---------|
| `AppLayout` | `components/Layout/AppLayout.tsx` | Sidebar + Header + Outlet |
| `Sidebar` | `components/Layout/Sidebar.tsx` | Role-filtered nav links |
| `Header` | `components/Layout/Header.tsx` | User info, logout button |
| `ProtectedRoute` | `routes/ProtectedRoute.tsx` | Route guard |
| `Dashboard` | `pages/Dashboard.tsx` | Stats overview (placeholder initially) |

## 9. Required Tests

| Test | Tool |
|------|------|
| Login with valid credentials → redirected to default page | Vitest + RTL |
| Login with invalid credentials → error message shown | Vitest + RTL |
| Protected route without login → redirect to /login | Vitest + RTL |
| Waiter visiting /inventory → redirect to /unauthorized | Vitest + RTL |
| Sidebar shows correct links for each role | Vitest + RTL |

## 10. Dashboard Page (Phase 1 placeholder)

Initially a simple summary page with:
- Active orders count
- Today's sales (if BRANCH_MANAGER)
- Low stock alerts (if BRANCH_MANAGER)
- Fleshed out fully in later phases when data is available
