# Spec F00: Frontend Foundation

## Objective
Set up both frontend applications (Admin Panel + Customer Menu) with Vite, React, TypeScript, Tailwind, and shared package.

## 1. Prerequisites
- Backend Phase 0 (Foundation) complete
- `packages/shared-types` package initialized

## 2. Project Structure
```
apps/
├── admin-panel/                    # Frontend #1 — Staff dashboard
│   ├── src/
│   │   ├── components/            # Reusable UI components
│   │   │   └── Layout/            # Sidebar, Header, Layout wrapper
│   │   ├── hooks/                 # useAuth, useOrdersSocket, React Query wrappers
│   │   ├── pages/                 # Page-level components
│   │   ├── routes/                # ProtectedRoute, route definitions
│   │   ├── services/              # apiClient.ts (axios), API call functions
│   │   ├── types/                 # Re-export from shared-types or local
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── tailwind.config.ts
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
│
├── customer-menu/                  # Frontend #2 — Public menu app
│   ├── src/
│   │   ├── components/            # CategoryTabs, MenuItemCard
│   │   ├── pages/                 # MenuView, NotFound
│   │   ├── services/              # publicMenuClient.ts (fetch, no axios)
│   │   ├── types/                 # MenuItem types
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── tailwind.config.ts
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json

packages/
└── shared-types/                   # Zod schemas shared across all 3 apps
    └── src/
        ├── schemas/               # auth.schema.ts, order.schema.ts, etc.
        └── index.ts
```

## 3. Tasks

| # | Task | App | Deliverable |
|---|------|-----|-------------|
| 1 | Init Vite + React + TypeScript project | Both | `npm create vite@latest` with React + TS template |
| 2 | Configure Tailwind CSS | Both | `tailwind.config.ts` with custom theme (colors, fonts) |
| 3 | Install React Router v6 | Admin Panel | Route structure ready |
| 4 | Install TanStack React Query v5 | Admin Panel | QueryClient setup in App.tsx |
| 5 | Set up `apiClient.ts` with Axios | Admin Panel | Axios instance with baseURL + token interceptor |
| 6 | Set up env vars: `VITE_API_URL`, `VITE_SOCKET_URL` | Both | `.env` files |
| 7 | Init Vitest + React Testing Library | Both | `npm test` runs |
| 8 | Set up `shared-types` package | Shared | Zod schemas importable from both apps |

## 4. Axios Client Setup (Admin Panel)

```typescript
// admin-panel/src/services/apiClient.ts
import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Request interceptor: attach access token
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor: silent refresh on 401
apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401 && !error.config._retry) {
      error.config._retry = true;
      try {
        const { data } = await axios.post(
          `${import.meta.env.VITE_API_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        localStorage.setItem('accessToken', data.data.accessToken);
        error.config.headers.Authorization = `Bearer ${data.data.accessToken}`;
        return apiClient(error.config);
      } catch {
        localStorage.removeItem('accessToken');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
```

## 5. Customer Menu Client (No Auth)

```typescript
// customer-menu/src/services/publicMenuClient.ts
const API_URL = import.meta.env.VITE_API_URL;

export async function fetchPublicMenu(qrToken: string): Promise<PublicMenuResponse> {
  const res = await fetch(`${API_URL}/menu/public/${qrToken}`);
  if (!res.ok) throw new Error('Menu not found');
  return res.json();
}
```

## 6. shared-types package structure

```typescript
// packages/shared-types/src/index.ts
export * from './schemas/auth.schema';
export * from './schemas/order.schema';
export * from './schemas/reservation.schema';
export * from './schemas/menu.schema';
export * from './schemas/inventory.schema';
export * from './schemas/table.schema';
export * from './schemas/branch.schema';

// Re-export Zod inferred types
export type { LoginInput, RegisterInput } from './schemas/auth.schema';
export type { CreateOrderInput } from './schemas/order.schema';
// etc.
```

## 7. Environment Variables

| Variable | Admin Panel | Customer Menu |
|----------|-------------|---------------|
| `VITE_API_URL` | Yes | Yes |
| `VITE_SOCKET_URL` | Yes | No |

## 8. Definition of Done
- [ ] Both apps run on different ports (`localhost:5173`, `localhost:5174`)
- [ ] `npm run build` produces separate `dist/` folders
- [ ] Admin Panel axios interceptor refreshes token on 401
- [ ] Customer Menu has no auth code, no axios, no React Query
