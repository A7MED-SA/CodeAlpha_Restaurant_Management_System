# Spec 01: Auth & Access Module

## 1. Dependencies
- Phase 0 (Foundation) complete
- `AppError` utility exists
- `errorHandler` middleware exists

## 2. Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| POST | `/api/v1/auth/register` | Bearer JWT | SUPER_ADMIN, BRANCH_MANAGER | Register a new user |
| POST | `/api/v1/auth/login` | None | — | Login, returns tokens |
| POST | `/api/v1/auth/refresh` | HttpOnly Cookie | — | Refresh access token |

## 3. Zod Schemas

```typescript
// registerSchema
body: {
  name: string().min(2),
  email: string().email(),
  password: string().min(8),
  role: enum([SUPER_ADMIN, BRANCH_MANAGER, WAITER, KITCHEN]),
  branchId: string().uuid().optional()  // required if role !== SUPER_ADMIN
}

// loginSchema
body: {
  email: string().email(),
  password: string()
}

// refreshSchema
cookies: {
  refreshToken: string()
}
```

**Rule:** `registerSchema` must validate that `branchId` is provided when `role !== SUPER_ADMIN`.

## 4. Service Methods

| Method | Input | Output | Logic |
|--------|-------|--------|-------|
| `register(data)` | RegisterInput | `{ user, accessToken, refreshToken }` | Check email uniqueness, hash password with bcrypt, create user, generate tokens |
| `login(data)` | LoginInput | `{ user, accessToken, refreshToken }` | Find user by email, bcrypt.compare, throw 401 with generic message on failure |
| `refreshToken(token)` | string | `{ accessToken, refreshToken }` | Verify refresh JWT, find user, generate new pair |
| `generateTokens(user)` | User | `{ accessToken, refreshToken }` | Sign JWT with `{ id, role, branchId }`, 15min / 7d expiry |

**Auth flow:** `bcrypt.hash(password, 12)` for register, `bcrypt.compare(password, hash)` for login.

## 5. Middleware

### 5.1 `middlewares/auth.ts`
- Extract `Authorization: Bearer <token>`
- Verify JWT with `JWT_ACCESS_SECRET`
- Attach `req.user = { id, role, branchId }` to request
- Return 401 if missing/invalid/expired

### 5.2 `middlewares/authorize.ts`
```typescript
authorize(...allowedRoles: UserRole[])
```
- Check `req.user.role` against allowed roles
- Return 403 if not authorized

### 5.3 `middlewares/branchScope.ts`
- Extract `branchId` from `req.user.branchId`
- For SUPER_ADMIN: extract from query param `?branchId=`
- Attach `req.branchId` for downstream use
- Return 401 if no branchId resolved
- **Critical:** all operational queries use `req.branchId` via `WHERE branchId = :branchId`

### 5.4 `middlewares/validate.ts` (from PRD §6)
- Generic middleware accepting a Zod schema
- Parses `{ body, params, query }`
- Returns 400 with uniform error shape on failure

## 6. Refresh Token Strategy
- Refresh token stored in **HttpOnly Cookie** only (no `localStorage`)
- Cookie options: `httpOnly: true, secure: true, sameSite: 'strict', path: '/api/v1/auth/refresh'`
- Access token returned in response body (not cookie)
- Refresh token also returned in body for initial storage, but primarily cookie-based

## 7. Error Scenarios

| Scenario | HTTP Code | Message |
|----------|-----------|---------|
| Invalid email or password | 401 | "Invalid email or password" (generic, no hint) |
| Email already exists | 409 | "Email already registered" |
| Missing/expired access token | 401 | "Authentication required" |
| Insufficient role | 403 | "Insufficient permissions" |
| Invalid refresh token | 401 | "Invalid refresh token" |
| BranchId required for non-SUPER_ADMIN | 400 | "Branch ID is required for this role" |

## 8. Type Extensions
```typescript
// types/express.d.ts
declare namespace Express {
  interface Request {
    user?: { id: string; role: UserRole; branchId?: string };
    branchId?: string;
  }
}
```

## 9. Internal File Order
1. `modules/auth/schema.zod.ts`
2. `utils/AppError.ts`
3. `middlewares/errorHandler.ts`
4. `middlewares/validate.ts`
5. `modules/auth/service.ts`
6. `middlewares/auth.ts`
7. `middlewares/authorize.ts`
8. `middlewares/branchScope.ts`
9. `modules/auth/controller.ts`
10. `modules/auth/route.ts`
11. `app.ts` (register router)

## 10. Required Tests

| Test | Type | Covers |
|------|------|--------|
| Register with valid data → 201 | Integration | UC-01 Main |
| Login with wrong password → 401 generic | Integration | UC-01 E1 |
| Protected route without token → 401 | Integration | auth middleware |
| Protected route with wrong role → 403 | Integration | authorize middleware |
| **Branch isolation: user from branch A cannot access branch B data** | Integration | branchScope middleware |
| Refresh token flow → new access token | Integration | UC-02 |

## 11. Branch Isolation Test (Critical)
- Create branch A + branch B
- Create user for branch A
- Use user's token to try reading branch B's data
- Must return 404/403, never branch B's data

**Go/No-Go:** This test must pass before any operational module is built.
