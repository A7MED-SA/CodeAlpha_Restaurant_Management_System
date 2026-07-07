# Frontend Documentation — Restaurant Management System

## PROJECT OVERVIEW

The frontend consists of two independent React applications:

1. **Admin Panel** (`apps/admin-panel`) — Full admin UI for restaurant staff (SUPER_ADMIN, BRANCH_MANAGER, WAITER, KITCHEN roles)
2. **Customer Menu** (`apps/customer-menu`) — Read-only public menu view accessible via QR code, no authentication

**Tech Stack (Admin Panel):** React 19, Vite 5, TypeScript 5.6, Tailwind CSS 4, TanStack React Query 5, React Router 6, React Hook Form 7 + Zod resolvers, Axios, Recharts, Socket.io Client

**Tech Stack (Customer Menu):** React 19, Vite 5, TypeScript, Tailwind CSS 4, React Router 6, no state management library

**Shared Package:** `packages/shared-types` — Zod schemas and inferred TypeScript types shared across both frontends and the API

---

## ROUTING STRUCTURE

### Admin Panel — Route Table

| Route | Page Component | Layout | Auth | Roles |
|-------|---------------|--------|------|-------|
| `/` | Redirect → `/dashboard` | None | No | — |
| `/login` | `<Login />` | None | No | All (unauthenticated) |
| `/unauthorized` | `<Unauthorized />` | None | No | All |
| `/dashboard` | `<Dashboard />` | `<Layout />` | Yes | SUPER_ADMIN, BRANCH_MANAGER |
| `/orders` | `<OrdersBoard />` | `<Layout />` | Yes | SUPER_ADMIN, BRANCH_MANAGER, WAITER |
| `/tables` | `<Tables />` | `<Layout />` | Yes | SUPER_ADMIN, BRANCH_MANAGER, WAITER |
| `/menu` | `<Menu />` | `<Layout />` | Yes | SUPER_ADMIN, BRANCH_MANAGER |
| `/inventory` | `<Inventory />` | `<Layout />` | Yes | SUPER_ADMIN, BRANCH_MANAGER |
| `/reports` | `<Reports />` (lazy loaded) | `<Layout />` | Yes | SUPER_ADMIN, BRANCH_MANAGER |
| `/branches` | `<Branches />` | `<Layout />` | Yes | SUPER_ADMIN only |
| `/users` | `<Users />` | `<Layout />` | Yes | SUPER_ADMIN, BRANCH_MANAGER |
| `/reservations` | `<Reservations />` | `<Layout />` | Yes | SUPER_ADMIN, BRANCH_MANAGER, WAITER |
| `/kitchen` | `<KitchenDisplay />` | `<Layout />` | Yes | SUPER_ADMIN, BRANCH_MANAGER, KITCHEN |

### Customer Menu — Route Table

| Route | Page Component | Auth |
|-------|---------------|------|
| `/menu/:qrToken` | `<MenuView />` | No (public) |
| `*` | `<NotFound />` | No |

**Routing Mechanism:**
- `<ProtectedRoute />` wraps all authenticated routes; redirects to `/login` if no user found
- `<RoleGate />` wraps individual routes; renders children only if `allowedRoles` includes user role; redirects to `/unauthorized` otherwise
- `<Layout />` is a nested route using `<Outlet />`
- `<Reports />` is the only lazy-loaded page (via `React.lazy` + `<Suspense>`)
- `<Suspense>` fallback: `<div className="p-8 text-center text-secondary-500">Loading...</div>`

---

## USER ROLES

Defined in `shared-types/src/schemas/auth.schema.ts`:

| Role | Enum Value | Landing Route |
|------|-----------|---------------|
| Super Admin | `SUPER_ADMIN` | `/dashboard` |
| Branch Manager | `BRANCH_MANAGER` | `/dashboard` |
| Waiter | `WAITER` | `/tables` |
| Kitchen Staff | `KITCHEN` | `/kitchen` |

**Role-based landing pages** are defined in `ROLE_LANDING`: `SUPER_ADMIN` → `/dashboard`, `BRANCH_MANAGER` → `/dashboard`, `WAITER` → `/tables`, `KITCHEN` → `/kitchen`.

---

## LAYOUTS

### App Layout (`components/Layout/Layout.tsx`)
```
+----------------------------------------------+
| Sidebar (w-64)  | Header (h-16)              |
|                 | BranchSelector + User+Logout|
|                 +------------------------------+
|                 | Main Content (p-6, scroll)   |
|                 | <Outlet />                  |
+----------------------------------------------+
```
- Fixed full-height layout: `flex h-screen bg-secondary-50`
- Sidebar is always visible when authenticated
- Includes `<ToastContainer />` at the bottom-right
- Uses `<Outlet />` for nested route rendering

### Login Layout (no layout component — inline in Login.tsx)
- Centered card: `flex min-h-screen items-center justify-center bg-secondary-50`
- No sidebar or header

### Unauthorized Layout (inline in Unauthorized.tsx)
- Centered 403 page: `flex min-h-screen items-center justify-center bg-secondary-50`

### Kitchen Display Layout (inline in KitchenDisplay.tsx)
- Full-screen page: `min-h-screen bg-secondary-50 p-8`
- Has its own header within the page (not using Layout component)
- Self-contained, no sidebar

### Customer Menu Layout (inline in MenuView.tsx)
- `min-h-screen bg-secondary-50` with centered max-w-3xl container
- Header with branch name and table number
- No sidebar, no authentication

---

## SHARED COMPONENTS

### Badge (`components/ui/Badge.tsx`)
- **Props:** `children: ReactNode`, `variant?: "success" | "danger" | "warning" | "neutral" | "info"` (default: "neutral")
- Renders a rounded pill span with color classes
- Variant classes: success=green, danger=red, warning=yellow, neutral=gray, info=blue

### Modal (`components/ui/Modal.tsx`)
- **Props:** `isOpen: boolean`, `onClose: () => void`, `title: string`, `children: ReactNode`, `size?: "sm" | "md" | "lg" | "xl"` (default: "md")
- Renders nothing when `isOpen` is false
- Overlay: `fixed inset-0 bg-black/50`, click on overlay closes modal
- Escape key closes modal; focus trap for Tab/Shift+Tab
- Saves and restores previous focus on open/close
- Size classes: sm=max-w-md, md=max-w-lg, lg=max-w-2xl, xl=max-w-4xl
- Accessible: `role="dialog"`, `aria-modal="true"`, `aria-label={title}`

### DataTable (`components/ui/DataTable.tsx`)
- **Props:** `columns: Column<T>[]`, `data: T[]`, `keyExtractor: (item: T) => string`, `emptyMessage?: string` (default: "No data available")
- Generic typed table component
- **Column<T> interface:** `{ key: string, header: string, render?: (item: T) => ReactNode }`
- Empty state: Centered SVG icon + message
- No built-in sorting, filtering, or pagination
- Responsive: `overflow-x-auto` wrapper

### Toast (`components/ui/Toast.tsx`)
- **Toast types:** `"success" | "error" | "info"`
- Global singleton pattern: `showToast(message, type)` calls internal `addToastFn`
- `<ToastContainer />` renders at `fixed bottom-4 right-4 z-50`
- Auto-dismisses after 5000ms
- Colors: success=green, error=red, info=blue

---

## SHARED HOOKS

### useAuth (`hooks/useAuth.tsx`)
- **Context:** `AuthContext` created via `createContext`, exported `useAuth()` consumer
- **State:**
  - `user: User | null` — derived from JWT stored in `localStorage("accessToken")`
  - `isLoading: boolean`
- **User interface:** `{ id: string, role: UserRole, branchId?: string, name: string }`
- **Functions:**
  - `login(email, password)` — POST `/auth/login`, stores accessToken in localStorage, decodes JWT
  - `logout()` — removes `accessToken` and `selectedBranchId` from localStorage
- **JWT storage:** localStorage key `"accessToken"`
- **Token validation:** On mount, checks JWT expiry via `isTokenExpired()`; removes expired tokens
- **Exported constants:** `ROLE_LANDING` mapping

### useOrdersSocket (`hooks/useOrdersSocket.ts`)
- **Params:** `{ branchId?: string, token: string | null }`
- Connects to Socket.io server at `VITE_SOCKET_URL` with auth `{ branchId, token }` and `transports: ["websocket"]`
- **Events listened:**
  - `order:new` → invalidates `["orders"]` query
  - `order:statusUpdated` → invalidates `["orders"]` query
  - `inventory:lowStock` → invalidates `["inventory"]` query
- Disconnects on unmount

---

## SHARED SERVICES

### apiClient (`services/apiClient.ts`)
- Axios instance with `baseURL: VITE_API_URL`
- **Request interceptor:** Attaches `Authorization: Bearer <token>` from localStorage
- **Request interceptor (branch):** If the JWT has no `branchId`, appends `branchId` from localStorage `selectedBranchId` as query param
- **Response interceptor (401):** Attempts silent refresh via POST `/auth/refresh` with `{ withCredentials: true }` (HttpOnly cookie). On success, updates accessToken and retries original request. On failure, removes token and redirects to `/login`.

---

## SHARED UTILITIES

### extractError (`utils/error.ts`)
- Extracts error message from Axios error response: `error.response.data.message` or `"Something went wrong"`

### decodeJwt / isTokenExpired (`utils/jwt.ts`)
- `decodeJwt(token)` — Base64-decodes JWT payload, returns `JwtPayload` or null
- `isTokenExpired(token)` — Checks `exp * 1000 < Date.now()`

---

## DESIGN SYSTEM INVENTORY

### Color Palette (Tailwind classes used across all pages)
- **Primary:** `primary-600` (buttons), `primary-700` (hover), `primary-50` (active nav bg), `primary-500` (focus ring)
- **Secondary:** `secondary-50` (page bg), `secondary-100` (button bg), `secondary-200` (borders), `secondary-300` (input borders), `secondary-400` (muted icons), `secondary-500` (muted text), `secondary-600` (secondary text), `secondary-700` (labels), `secondary-800`, `secondary-900` (headings)
- **Semantic colors:** `red-50`/`red-100`/`red-600`/`red-700`/`red-800` (errors, danger), `green-50`/`green-100`/`green-600`/`green-700`/`green-800` (success), `yellow-50`/`yellow-100`/`yellow-700`/`yellow-800` (warning), `blue-50`/`blue-100`/`blue-600`/`blue-800` (info), `purple-600` (served), `emerald-600` (paid)

### Typography
- Page headings: `text-2xl font-bold text-secondary-900`
- Section headings: `text-lg font-semibold text-secondary-900`
- Body text: `text-sm text-secondary-600`
- Labels: `text-sm font-medium text-secondary-700`
- Table headers: `text-xs font-medium text-secondary-500 uppercase tracking-wider`
- Table cells: `text-sm text-secondary-900`

### Spacing
- Page padding: `p-6`
- Section gap: `space-y-8`
- Card padding: `p-5` or `p-6`
- Button padding: `px-4 py-2` or `px-4 py-2.5`

### Shadows/Borders
- Cards: `rounded-lg border border-secondary-200`
- Buttons: `rounded-lg` or `rounded-md`
- Inputs: `rounded-md border border-secondary-300 shadow-sm`
- Modals: `rounded-lg border border-secondary-200 shadow-xl`
- Table wrapper: `bg-white rounded-lg border border-secondary-200` or `shadow-sm`

### Icons
- All icons are Heroicons SVG inline paths via `stroke="currentColor"`
- Sizes: `h-5 w-5` (nav), `h-8 w-8` (logo), `h-12 w-12` (empty state), `h-4 h-4` (small)

---

# PAGES

---

## LOGIN PAGE

**Route:** `/login`
**Component:** `pages/Login.tsx`
**Layout:** Inline centered card (no `<Layout />`)
**Auth:** Unauthenticated only; redirects authenticated users to their ROLE_LANDING

### UI Elements
- Restaurant icon (SVG building)
- Title: "Restaurant Admin"
- Form with:
  - Email input (type="email", autoComplete="email")
  - Password input (type="password", autoComplete="current-password")
  - Submit button "Sign In" / "Signing in..."
- Root error alert (red banner): "Invalid email or password"

### Form
- **Library:** React Hook Form + `zodResolver(loginSchema)`
- **Mode:** `onChange`
- **Fields:**
  | Field | Type | Required | Validation |
  |-------|------|----------|------------|
  | email | string email | Yes | Valid email format |
  | password | string | Yes | Min 6 characters |
- **Submit:** Calls `login(data.email, data.password)` from `useAuth`
- **Success:** Navigates to `ROLE_LANDING[user.role]`
- **Error:** Sets root error "Invalid email or password" (generic — no distinction between wrong email vs wrong password)
- **Disabled state:** Button disabled when `!isValid || isLoading`

### States
- **Authenticated:** Redirect to role landing page
- **Loading:** Button shows "Signing in...", input disabled
- **Validation errors:** Inline per-field error messages, red border on input
- **API error:** Red alert banner at top of form

### API
- **Endpoint:** `POST /auth/login`
- **Body:** `{ email: string, password: string }`
- **Response:** Stores `accessToken` in localStorage

---

## DASHBOARD

**Route:** `/dashboard`
**Component:** `pages/Dashboard.tsx`
**Layout:** `<Layout />` (sidebar + header)
**Roles:** SUPER_ADMIN, BRANCH_MANAGER
**API Calls:**
- `GET /orders` — all orders for active orders count (query: `["orders"]`)
- `GET /reports/daily-sales?date=<today>` (query: `["daily-sales", todayString()]`)
- `GET /reports/stock-alerts` (query: `["stock-alerts"]`)

### Components
| Component | Description | Children |
|-----------|------------|----------|
| Dashboard (page) | Main dashboard overview | StatCards, Low Stock section |
| DataTable | Alert items table | — |
| Badge | Low stock count badge | — |

### UI Elements
- Welcome heading with user name: "Welcome back, {user?.name}"
- Stat cards (3-column grid):
  1. **Active Orders** — Count of PENDING + PREPARING orders, sub-counts for pending/preparing
  2. **Today's Sales** — Total sales value (EGP currency), order count
  3. **Inventory Alerts** — Count of stock alerts, "items below threshold"
- Low Stock Items section (conditionally rendered when `stockAlerts.length > 0`)
- Badge: "N low" (danger variant)

### Table (Low Stock Alerts)
| Column | Key | Sortable | Render |
|--------|-----|----------|--------|
| Item | itemName | No | Text |
| In Stock | quantityInStock | No | Red bold text |
| Threshold | reorderThreshold | No | Text |

### States
- **Loading (orders):** Active orders card shows pulsing `…` with `animate-pulse`
- **Loading (sales):** Sales card shows pulsing `…`
- **Loading (alerts):** Inventory card shows pulsing `…`
- **Empty (sales):** "No data" text
- **Empty (alerts no data):** Section not rendered (conditional `stockAlerts.length > 0`)
- **DataTable empty:** "No stock alerts"

### Polling
- Orders refetch every 30 seconds (`refetchInterval: 30_000`)

---

## ORDERS BOARD

**Route:** `/orders`
**Component:** `pages/OrdersBoard.tsx`
**Layout:** `<Layout />`
**Roles:** SUPER_ADMIN, BRANCH_MANAGER, WAITER
**API Calls:**
- `GET /orders` (query: `["orders"]`, refetchInterval: 60000)
- `PUT /orders/:id/status` — update order status
- `DELETE /orders/:id` — cancel order

### Components
| Component | Description | Props |
|-----------|------------|-------|
| OrdersBoard (page) | Kanban column layout | — |
| OrderCard | Individual order ticket | order, userRole, onStatusChange, onCancel, onAddItems |
| AddItemsModal | Add items to existing order | order, onSuccess, onCancel |
| Modal | Cancel confirmation | — |

### Kanban Columns (4 columns)
| Status | Label | Color |
|--------|-------|-------|
| PENDING | Pending | bg-yellow-50 border-yellow-200 |
| PREPARING | Preparing | bg-blue-50 border-blue-200 |
| READY | Ready | bg-green-50 border-green-200 |
| SERVED | Served | bg-secondary-50 border-secondary-200 |

### UI Elements
- Refresh button (top right): "Refresh" / "Refreshing..."
- Column count badges (rounded-full)
- Order cards with status badge, table number, items, time elapsed, total amount
- Error banner: "Connection lost. Showing last known state. Retrying..."

### OrderCard Component (`components/Orders/OrderCard.tsx`)
- **Displays:** Table number, status badge, items (quantity x name), optional notes, elapsed time, total
- **Contextual action buttons (role-gated):**
  - "Start Preparing" (PENDING → PREPARING) — KITCHEN, BRANCH_MANAGER, SUPER_ADMIN
  - "Mark Ready" (PREPARING → READY) — KITCHEN, BRANCH_MANAGER, SUPER_ADMIN
  - "Mark Served" (READY → SERVED) — WAITER, BRANCH_MANAGER, SUPER_ADMIN
  - "Mark Paid" (SERVED → PAID) — WAITER, BRANCH_MANAGER, SUPER_ADMIN
  - "Add Items" — WAITER, BRANCH_MANAGER, SUPER_ADMIN (not when PAID/CANCELLED/SERVED)
  - "Cancel Order" — BRANCH_MANAGER, SUPER_ADMIN (only PENDING/PREPARING)
- **Visibility logic:** All buttons are conditionally rendered based on current order status AND user role
- **Time display:** `timeSince()` helper: "just now", "5m ago", "2h 3m ago"

### AddItemsModal (`components/Orders/AddItemsModal.tsx`)
- **Trigger:** "Add Items" button on OrderCard
- **API:** `POST /orders/:id/items`
- **Layout:** Modal with menu browser + cart sidebar
- **Category tabs:** Dynamic list from available menu items
- **Menu grid:** Clickable item cards (name, description, price, "Add" badge)
- **Cart:** Quantity controls (+/- buttons), remove button, subtotal
- **Submit:** "Add Items" button (disabled when cart empty or loading)

### States
- **Loading:** "Loading..." in each column
- **Empty column:** "No orders"
- **Error banner:** Red alert when API fails, "Connection lost"
- **Cancel modal:** Confirmation text about inventory restock
- **AddItems loading:** Modal shows "Loading menu..." when menu query is loading

### Polling
- Refetch every 60 seconds
- Socket.io real-time updates via `useOrdersSocket`

---

## KITCHEN DISPLAY

**Route:** `/kitchen`
**Component:** `pages/KitchenDisplay.tsx`
**Layout:** Self-contained (no `<Layout />`), full screen `min-h-screen bg-secondary-50 p-8`
**Roles:** SUPER_ADMIN, BRANCH_MANAGER, KITCHEN
**API Calls:**
- `GET /orders` (query: `["orders"]`)
- `PUT /orders/:id/status`

### Components
| Component | Children |
|-----------|----------|
| KitchenTicketCard | Inline elapsed timer |

### Kanban Columns (3 columns)
| Status | Label |
|--------|-------|
| PENDING | New Orders |
| PREPARING | In Progress |
| READY | Ready for Pickup |

### KitchenTicketCard (`components/Orders/KitchenTicketCard.tsx`)
- Large order ticket: order ID (first 8 chars), elapsed time, large table number, item list with quantities
- **Urgent indicator:** If elapsed > 15 minutes, card border becomes `border-red-400` and time badge becomes red
- **Elapsed timer:** `useElapsed()` custom hook re-renders every 60 seconds
- **Action buttons:**
  - "Start Preparing" (PENDING → PREPARING)
  - "Mark Ready" (PREPARING → READY)
  - "Ready for pickup" (READY — static text, green background)
- All buttons disabled while `pending` is true
- Items display: large text (`text-2xl` for quantity, `text-xl` for name)

### States
- **Loading:** "Loading..."
- **Empty column:** "No orders"

### Polling
- Refetch every 60 seconds
- Socket.io updates

---

## TABLES

**Route:** `/tables`
**Component:** `pages/Tables.tsx`
**Layout:** `<Layout />`
**Roles:** SUPER_ADMIN, BRANCH_MANAGER, WAITER
**API Calls:**
- `GET /tables` (query: `["tables"]`, refetchInterval: 10000)
- `POST /tables`
- `PUT /tables/:id`
- `PATCH /tables/:id/status`
- `GET /tables/:id/qrcode` (returns Blob)

### Components
| Component | Children |
|-----------|----------|
| TableMap | Badge per table card |
| TableForm | — |
| OrderForm | — |
| Modal | Create/Edit table modals |

### TableMap (`components/Tables/TableMap.tsx`)
- **Empty state:** SVG grid icon + "No tables yet. Add your first table to get started."
- **Grid:** `grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4`
- **Each table:** Button card with:
  - Table number (text-2xl font-bold)
  - "Seats N" capacity text
  - Status badge (color-coded)
  - Selected state: `ring-2 ring-primary-500 ring-offset-2`
- **Status colors:**
  - AVAILABLE: bg-green-50 border-green-300, badge="success"
  - OCCUPIED: bg-red-50 border-red-300, badge="danger"
  - RESERVED: bg-yellow-50 border-yellow-300, badge="warning"

### Table Action Panel (conditional: shown when `selectedTable` is set)
- Shows: Table number, status, capacity
- **Action buttons (role-gated):**
  - "Edit" — SUPER_ADMIN, BRANCH_MANAGER
  - "Create Order" — only when AVAILABLE
  - "Print QR" — opens print window with QR code image
  - Status transition buttons: "Set Available", "Set Occupied", "Set Reserved" (computed via `getAvailableTransitions()`)

### getAvailableTransitions()
- AVAILABLE → [OCCUPIED, RESERVED]
- OCCUPIED → [AVAILABLE, RESERVED]
- RESERVED → [AVAILABLE, OCCUPIED]

### Legend
- Colored dots: green=Available, red=Occupied, yellow=Reserved

### TableForm (`components/Tables/TableForm.tsx`)
- Fields: tableNumber (number, required), capacity (number, required, max 20)
- Validation: `createTableSchema` from shared-types

### OrderForm (`components/Orders/OrderForm.tsx`)
- **Trigger:** "Create Order" button on selected table
- **API:** `POST /orders`
- **Layout:** Modal with menu browser + cart (identical structure to AddItemsModal)
- **Fields:** tableId (pass through), items (cart array from menu browser)
- **On success:** Invalidates both `["orders"]` and `["tables"]` queries
- **Submit button:** "Place Order - $XX.XX"
- **Loading state:** "Loading menu..." modal

### States
- **Loading:** "Loading tables..."
- **Empty:** TableMap shows empty state, no tables message
- **Status error:** Red text below action buttons when status update fails
- **Print error:** Toast "Failed to load QR code"

### Polling
- Tables refetch every 10 seconds

---

## MENU MANAGEMENT

**Route:** `/menu`
**Component:** `pages/Menu.tsx`
**Layout:** `<Layout />`
**Roles:** SUPER_ADMIN, BRANCH_MANAGER
**API Calls:**
- `GET /menu` (query: `["menu"]`)
- `GET /inventory` (query: `["inventory"]`)
- `POST /menu`
- `PUT /menu/:id`
- `DELETE /menu/:id`

### Components
| Component | Children |
|-----------|----------|
| Category tabs (inline) | — |
| DataTable | — |
| Badge | — |
| Modal | Create/Edit modals |
| MenuItemForm | — |

### UI Elements
- Category tabs: inline button group in a `bg-secondary-100 p-1 rounded-lg` container
- Categories: "All", "Appetizer", "Main Course", "Dessert", "Beverage", "Sides", "Specials"
- DataTable columns:

| Column | Key | Render |
|--------|-----|--------|
| Name | name | Text |
| Category | category | Badge (neutral) |
| Price | price | `$XX.XX` format |
| Available | isAvailable | Badge (success/danger) |
| Ingredients | ingredients | Count of ingredients |
| Actions | actions | See below |

### Row Actions (role-gated: SUPER_ADMIN, BRANCH_MANAGER)
- "Hide"/"Show" — toggles `isAvailable`
- "Edit" — opens Edit modal
- "Delete" — `confirm()` dialog then delete

### MenuItemForm (`components/Menu/MenuItemForm.tsx`)
- **Fields:**
  | Field | Type | Validation | Notes |
  |-------|------|-----------|-------|
  | name | text | Min 2 chars | — |
  | description | textarea | Max 500 chars | Optional |
  | price | number (step 0.01) | Positive | valueAsNumber |
  | category | select | Min 2 chars | Dropdown from CATEGORIES |
  | imageUrl | url | Valid URL or empty | Optional |
  | ingredients | dynamic array | Min 1 required | useFieldArray |
- **Ingredients sub-form:** Dynamic list with select (inventory items) + quantity input + remove button
- "Add Ingredient" button
- **Scroll:** `max-h-[70vh] overflow-y-auto`

### States
- **Loading:** "Loading menu..."
- **Empty DataTable:** "No menu items in this category."
- **Category filter:** Controlled via `useMemo` filter on `activeCategory`
- **Delete:** Native `confirm()` dialog

---

## INVENTORY

**Route:** `/inventory`
**Component:** `pages/Inventory.tsx`
**Layout:** `<Layout />`
**Roles:** SUPER_ADMIN, BRANCH_MANAGER
**API Calls:**
- `GET /inventory` (query: `["inventory"]`)
- `POST /inventory`
- `PUT /inventory/:id`

### Components
| Component | Children |
|-----------|----------|
| DataTable | — |
| Badge | Status badges |
| Modal | Create/Edit/Restock modals |
| InventoryForm | — |

### Table Columns
| Column | Key | Render |
|--------|-----|--------|
| Item Name | itemName | Text |
| Unit | unit | Text |
| Qty in Stock | quantityInStock | Color-coded based on stock status |
| Reorder Threshold | reorderThreshold | Number |
| Supplier | supplier | Text or "—" dash |
| Status | status | Badge: "Low Stock" (danger), "Approaching" (warning), "In Stock" (success) |
| Actions | actions | See below |

### Stock Status Logic (`getStockStatus()`)
- `quantityInStock < reorderThreshold` → danger (red text/badge "Low Stock")
- `quantityInStock <= reorderThreshold * 1.5` → warning (yellow text/badge "Approaching")
- Otherwise → normal (badge "In Stock")

### Row Actions (role-gated: SUPER_ADMIN, BRANCH_MANAGER)
- "Restock" — opens restock modal
- "Edit" — opens edit modal

### Restock Modal
- **Trigger:** "Restock" button
- **Input:** Quantity to add (number, step 0.01, min 0.01)
- **Display:** Current stock + unit
- **Submit:** Calls `updateInventoryItem` adding quantity to `quantityInStock`
- **Buttons:** Cancel + "Restock" / "Restocking..." (green)
- **Disabled condition:** `!restockQty || parseFloat(restockQty) <= 0 || loading`

### InventoryForm (`components/Inventory/InventoryForm.tsx`)
- **Fields:**
  | Field | Type | Validation |
  |-------|------|-----------|
  | itemName | text | Min 2 chars |
  | unit | text | Min 1 char, placeholder "e.g. kg, liters, pcs" |
  | quantityInStock | number (step 0.01) | Min 0 |
  | reorderThreshold | number (step 0.01) | Min 0 |
  | supplier | text | Optional |
- **Validation:** `inventoryFormSchema` from shared-types
- **Default values:** itemName="", unit="", quantityInStock=0, reorderThreshold=0, supplier=""

### States
- **Loading:** "Loading inventory..."
- **Empty DataTable:** "No inventory items yet."
- **Restock:** Input validation blocks negative/zero values

---

## BRANCHES

**Route:** `/branches`
**Component:** `pages/Branches.tsx`
**Layout:** `<Layout />`
**Roles:** SUPER_ADMIN only
**API Calls:**
- `GET /branches` (query: `["branches"]`)
- `POST /branches`
- `PUT /branches/:id`
- `PATCH /branches/:id/toggle-active`

### Components
| Component | Children |
|-----------|----------|
| DataTable | — |
| Badge | Status badge |
| Modal | Create/Edit modals |
| BranchForm | — |
| DeactivateModal | Modal (confirmation) |

### Table Columns
| Column | Key | Render |
|--------|-----|--------|
| Name | name | Text |
| Address | address | Text |
| Phone | phone | Text |
| Status | isActive | Badge: "Active" (success) or "Inactive" (danger) |
| Actions | actions | See below |

### Row Actions (SUPER_ADMIN only)
- "Edit" — opens edit modal
- "Deactivate" / "Activate" — toggles `isActive`

### Deactivate Modal (`components/Branches/DeactivateModal.tsx`)
- **Props:** isOpen, onClose, onConfirm, branchName, activeOrders?, isSubmitting?
- **Warning (conditional):** If `activeOrders > 0`, yellow warning box: "This branch has N active order(s). Deactivating will prevent new orders but won't cancel existing ones."
- **Buttons:** Cancel + "Deactivate" / "Deactivating..."
- **Two modals pattern:** First modal triggers toggle with `force: false`; if server returns `requiresConfirmation` with `activeOrders`, a second DeactivateModal renders with the warning

### BranchForm (`components/Branches/BranchForm.tsx`)
- **Fields:**
  | Field | Type | Validation |
  |-------|------|-----------|
  | Branch Name | text | Min 2 chars |
  | Address | text | Min 5 chars |
  | Phone | text | Min 7 chars |
- **Validation:** `createBranchSchema` from shared-types (manual `safeParse`, not react-hook-form)
- **State:** Uses `useState` for formData, errors, isSubmitting, serverError
- **Submit button:** "Create Branch" or "Update Branch"

### States
- **Loading:** "Loading branches..."
- **Empty DataTable:** "No branches found"
- **Deactivate flow:** Two-step confirmation when active orders exist

---

## USERS

**Route:** `/users`
**Component:** `pages/Users.tsx`
**Layout:** `<Layout />`
**Roles:** SUPER_ADMIN, BRANCH_MANAGER
**API Calls:**
- `GET /users` (query: `["users"]`)
- `POST /users`
- `PUT /users/:id`
- `DELETE /users/:id`

### Components
| Component | Children |
|-----------|----------|
| DataTable | — |
| Badge | Role badges |
| Modal | Create/Edit/Deactivate modals |
| UserForm | — |

### Table Columns
| Column | Key | Render |
|--------|-----|--------|
| Name | name | Text |
| Email | email | Text |
| Role | role | Badge: SUPER_ADMIN (danger), BRANCH_MANAGER (warning), WAITER/KITCHEN (neutral) |
| Actions | actions | See below |

### Row Actions (SUPER_ADMIN only)
- "Edit" — opens edit modal
- "Deactivate" — hidden for current user (`user.id !== currentUser?.id`)

### UserForm (`components/Users/UserForm.tsx`)
- **Fields:**
  | Field | Type | Validation | Conditional |
  |-------|------|-----------|-------------|
  | Name | text | Min 2 chars | — |
  | Email | email | Valid email | — |
  | Password | password | Min 8 chars | Hidden when editing |
  | Role | select | — | MANAGER: [WAITER, KITCHEN]; SUPER_ADMIN: [BRANCH_MANAGER, WAITER, KITCHEN] |
  | Branch | select (UUID) | Required | Only for SUPER_ADMIN |
- **Validation:** `createUserFormSchema` from shared-types (password partial when editing)
- **Default role:** WAITER
- **Default branch:** current user's branchId
- **Fetches branches** for branch selector

### Deactivate Modal (inline in Users.tsx)
- Shows: "Are you sure you want to deactivate {name}? They won't be able to log in until reactivated."
- Buttons: Cancel + "Deactivate" / "Deactivating..."

### States
- **Loading:** "Loading users..."
- **Empty DataTable:** "No users found"

---

## RESERVATIONS

**Route:** `/reservations`
**Component:** `pages/Reservations.tsx`
**Layout:** `<Layout />`
**Roles:** SUPER_ADMIN, BRANCH_MANAGER, WAITER
**API Calls:**
- `GET /reservations?date=<date>` (query: `["reservations", branchId, filterDate]`)
- `GET /tables` (query: `["tables", branchId]`)
- `POST /reservations`
- `PUT /reservations/:id/cancel`

### Components
| Component | Children |
|-----------|----------|
| DataTable | — |
| Badge | Status badge |
| Modal | Create/Cancel modals |
| ReservationForm | — |

### Table Columns
| Column | Key | Render |
|--------|-----|--------|
| Customer Name | customerName | Text |
| Phone | phoneNumber | Text |
| Table # | table | "Table N" format |
| Guests | numberOfGuests | Number |
| Date / Time | reservationDate | `toLocaleString` with dateStyle="medium", timeStyle="short" |
| Status | status | Badge: Confirmed (success), Cancelled (danger), Completed (neutral) |
| Actions | actions | "Cancel" (only CONFIRMED) |

### UI Elements
- Date filter input (type="date"), default: today
- Create Reservation button

### ReservationForm (`components/Reservations/ReservationForm.tsx`)
- **Fields:**
  | Field | Type | Validation |
  |-------|------|-----------|
  | Customer Name | text | Min 2 chars |
  | Phone Number | text | Egyptian mobile regex: `/^01[0-2,5]{1}[0-9]{8}$/` |
  | Number of Guests | number | Min 1, Max 20 |
  | Table | select | UUID, options show "Table N (Capacity: N)" |
  | Date & Time | datetime-local | Must be future |
- **Validation:** `createReservationSchema`
- **Tables filtered:** Only AVAILABLE tables
- **Server error:** Red alert above form

### Cancel Modal
- Shows: "Are you sure you want to cancel this reservation?"
- Buttons: "Keep Reservation" + "Cancel Reservation" / "Cancelling..."

### States
- **Loading:** "Loading reservations..."
- **Empty DataTable:** "No reservations for this date"
- **Server error:** Displayed in modal on create failure

---

## REPORTS

**Route:** `/reports`
**Component:** `pages/Reports.tsx` (lazy loaded)
**Layout:** `<Layout />`
**Roles:** SUPER_ADMIN, BRANCH_MANAGER
**API Calls:**
- `GET /reports/daily-sales?date=<date>`
- `GET /reports/top-items?range=<range>`
- `GET /reports/stock-alerts`
- `GET /reports/branches-comparison?startDate=&endDate=` (SUPER_ADMIN only)

### Components
| Component | Children |
|-----------|----------|
| DataTable | Stock alerts |
| Badge | Low stock count |
| BarChart (Recharts) | Top items, Branches comparison |
| Stat cards | Daily sales |

### UI Elements
- Date picker for daily sales (type="date")
- Range selector for top items (select: "Last 7 days", "Last 30 days", "Last 90 days")
- Stat cards: Total Sales, Orders, Avg Order Value
- BarChart (Recharts `ResponsiveContainer`): Top Items (Qty Sold), Branches Comparison (Sales)

### Sections
1. **Daily Sales:** 3 stat cards (totalSales, orderCount, averageOrderValue)
2. **Top Items:** BarChart with `dataKey="totalQuantitySold"`, angled X-axis, currency tooltip
3. **Stock Alerts:** DataTable (columns: Item, In Stock red, Threshold) + "N low" badge
4. **Branches Comparison** (SUPER_ADMIN only): BarChart with `dataKey="totalSales"`

### States
- **Loading:** Per-section loading messages
- **Empty:** Per-section "No data for this date", "No item data for this period", "All stock levels are healthy", "No comparison data"
- **Currency:** EGP with `Intl.NumberFormat("en-EG", { style: "currency", currency: "EGP" })`

---

## UNAUTHORIZED

**Route:** `/unauthorized`
**Component:** `pages/Unauthorized.tsx`
**Layout:** Inline centered
**Auth:** None (public)
- Shows: "403", "Access Denied", "You don't have permission to access this page."
- Link: "Back to Dashboard" → `/dashboard`

---

## CUSTOMER MENU — MenuView

**Route:** `/menu/:qrToken`
**Component:** `pages/MenuView.tsx`
**Layout:** Self-contained
**Auth:** None (public)
**API:** `GET /menu/public/:qrToken` (raw fetch, not axios)

### Components
| Component | Children |
|-----------|----------|
| CategoryTabs | — |
| MenuItemCard | — |
| LoadingSkeleton | — |
| NotFound | 404 page |

### CategoryTabs (`components/CategoryTabs.tsx`)
- Horizontal scrollable pills, min touch target: `min-h-[44px]`
- Active: `bg-primary-600 text-white`
- Inactive: `bg-white text-secondary-600`

### MenuItemCard (`components/MenuItemCard.tsx`)
- Horizontal card: image (optional, lazy loaded), name, description, price, "Unavailable" badge

### LoadingSkeleton (`components/LoadingSkeleton.tsx`)
- `animate-pulse` placeholders for header, 3 tabs, 4 menu items

### States
- **Loading:** `<LoadingSkeleton />`
- **Not found (404):** `<NotFound />` with desk message
- **Server error:** "Unable to load the menu. Please try again."

---

# COMPONENT INVENTORY

| Component | File | Type | Used On |
|-----------|------|------|---------|
| Badge | `components/ui/Badge.tsx` | Shared UI | Dashboard, Branches, Users, Inventory, Menu, OrdersBoard, Reservations, Reports, Tables |
| DataTable | `components/ui/DataTable.tsx` | Shared UI | Dashboard, Branches, Users, Inventory, Menu, Reservations, Reports |
| Modal | `components/ui/Modal.tsx` | Shared UI | Branches, Users, Inventory, Menu, OrdersBoard, Tables, Reservations |
| Toast / ToastContainer | `components/ui/Toast.tsx` | Shared UI | Branches, Users, Inventory, Menu, OrdersBoard, KitchenDisplay, Tables, Reservations |
| Layout | `components/Layout/Layout.tsx` | Layout | All authenticated pages |
| Sidebar | `components/Layout/Sidebar.tsx` | Layout | Layout |
| Header | `components/Layout/Header.tsx` | Layout | Layout |
| BranchSelector | `components/Layout/BranchSelector.tsx` | Layout | Header |
| ProtectedRoute | `routes/ProtectedRoute.tsx` | Route guard | App |
| RoleGate | `routes/RoleGate.tsx` | Route guard | App |
| BranchForm | `components/Branches/BranchForm.tsx` | Form | Branches |
| DeactivateModal | `components/Branches/DeactivateModal.tsx` | Form/Modal | Branches |
| UserForm | `components/Users/UserForm.tsx` | Form | Users |
| InventoryForm | `components/Inventory/InventoryForm.tsx` | Form | Inventory |
| MenuItemForm | `components/Menu/MenuItemForm.tsx` | Form | Menu |
| OrderForm | `components/Orders/OrderForm.tsx` | Form/Modal | Tables |
| OrderCard | `components/Orders/OrderCard.tsx` | Card | OrdersBoard |
| KitchenTicketCard | `components/Orders/KitchenTicketCard.tsx` | Card | KitchenDisplay |
| AddItemsModal | `components/Orders/AddItemsModal.tsx` | Form/Modal | OrdersBoard |
| ReservationForm | `components/Reservations/ReservationForm.tsx` | Form | Reservations |
| TableMap | `components/Tables/TableMap.tsx` | Visual | Tables |
| TableForm | `components/Tables/TableForm.tsx` | Form | Tables |
| CategoryTabs | `components/CategoryTabs.tsx` (customer) | UI | Customer MenuView |
| MenuItemCard | `components/MenuItemCard.tsx` (customer) | Card | Customer MenuView |
| LoadingSkeleton | `components/LoadingSkeleton.tsx` (customer) | UI | Customer MenuView |

---

# API MAPPING

| Page | Component | User Action | Endpoint | Method | Query Key Invalidation |
|------|-----------|-------------|----------|--------|----------------------|
| Login | Login | Sign In | `/auth/login` | POST | — |
| Dashboard | Dashboard | View | `/orders` | GET | — |
| Dashboard | Dashboard | View | `/reports/daily-sales` | GET | — |
| Dashboard | Dashboard | View | `/reports/stock-alerts` | GET | — |
| Branches | Branches | View | `/branches` | GET | — |
| Branches | Branches | Create | `/branches` | POST | `["branches"]` |
| Branches | Branches | Edit | `/branches/:id` | PUT | `["branches"]` |
| Branches | Branches | Toggle Active | `/branches/:id/toggle-active` | PATCH | `["branches"]` |
| Users | Users | View | `/users` | GET | — |
| Users | Users | Create | `/users` | POST | `["users"]` |
| Users | Users | Edit | `/users/:id` | PUT | `["users"]` |
| Users | Users | Deactivate | `/users/:id` | DELETE | `["users"]` |
| Inventory | Inventory | View | `/inventory` | GET | — |
| Inventory | Inventory | Create | `/inventory` | POST | `["inventory"]` |
| Inventory | Inventory | Edit | `/inventory/:id` | PUT | `["inventory"]` |
| Inventory | Inventory | Restock | `/inventory/:id` | PUT | `["inventory"]` |
| Menu | Menu | View | `/menu` | GET | — |
| Menu | Menu | Create | `/menu` | POST | `["menu"]` |
| Menu | Menu | Edit | `/menu/:id` | PUT | `["menu"]` |
| Menu | Menu | Delete | `/menu/:id` | DELETE | `["menu"]` |
| Menu | Menu | Toggle Available | `/menu/:id` | PUT | `["menu"]` |
| Tables | Tables | View | `/tables` | GET | — |
| Tables | Tables | Create | `/tables` | POST | `["tables"]` |
| Tables | Tables | Edit | `/tables/:id` | PUT | `["tables"]` |
| Tables | Tables | Change Status | `/tables/:id/status` | PATCH | `["tables"]` |
| Tables | Tables | Print QR | `/tables/:id/qrcode` | GET blob | — |
| Tables/Orders | OrderForm | Create Order | `/orders` | POST | `["orders"]`, `["tables"]` |
| OrdersBoard | OrdersBoard | View | `/orders` | GET | — |
| OrdersBoard | OrderCard | Update Status | `/orders/:id/status` | PUT | `["orders"]` |
| OrdersBoard | OrderCard | Cancel Order | `/orders/:id` | DELETE | `["orders"]` |
| OrdersBoard | AddItemsModal | Add Items | `/orders/:id/items` | POST | `["orders"]` |
| KitchenDisplay | KitchenDisplay | View | `/orders` | GET | — |
| KitchenDisplay | KitchenTicketCard | Update Status | `/orders/:id/status` | PUT | `["orders"]` |
| Reservations | Reservations | View | `/reservations?date=` | GET | — |
| Reservations | Reservations | Create | `/reservations` | POST | `["reservations"]` |
| Reservations | Reservations | Cancel | `/reservations/:id/cancel` | PUT | `["reservations"]` |
| Reports | Reports | View Daily Sales | `/reports/daily-sales` | GET | — |
| Reports | Reports | View Top Items | `/reports/top-items` | GET | — |
| Reports | Reports | View Stock Alerts | `/reports/stock-alerts` | GET | — |
| Reports | Reports | Branch Compare | `/reports/branches-comparison` | GET | — |
| Customer Menu | MenuView | View Menu | `/menu/public/:qrToken` | GET | — |
| — | apiClient | Refresh Token | `/auth/refresh` | POST | — |

---

# BUSINESS RULES

### Order Status Machine
```
PENDING → PREPARING → READY → SERVED → PAID
  ↓          ↓
CANCELLED  CANCELLED
```
- Only BRANCH_MANAGER and SUPER_ADMIN can cancel (PENDING or PREPARING)
- KITCHEN can move PENDING→PREPARING and PREPARING→READY
- WAITER, BRANCH_MANAGER, SUPER_ADMIN can move READY→SERVED and SERVED→PAID
- "Add Items" available for non-terminal statuses (not PAID, CANCELLED, SERVED)

### Table Status Machine
```
AVAILABLE ←→ OCCUPIED
AVAILABLE ←→ RESERVED
OCCUPIED ←→ RESERVED
```

### Reservation Status
- `CONFIRMED` → `CANCELLED` (via cancel action)
- `CONFIRMED` → `COMPLETED` (server-side)

### Branch Deactivation
- If branch has active orders, requires second confirmation with `force: true`

### Stock Status Rules
- `quantity < threshold` → "Low Stock"
- `quantity <= threshold * 1.5` → "Approaching"
- Otherwise → "In Stock"

### Inventory Restock
- Quantity added to current stock (not replacing)

### Reservation Validation
- Egyptian mobile format: `01[0-2,5]{1}[0-9]{8}`
- Future date required, max 20 guests
- Only AVAILABLE tables shown

### Branch Selector (SUPER_ADMIN only)
- Stored in `localStorage("selectedBranchId")`
- Changing branch reloads window

### Token Refresh
- On 401, silent refresh via HttpOnly cookie

---

# UI STATES MATRIX

| Page | Loading | Empty | Error | Edge Case |
|------|---------|-------|-------|-----------|
| Login | "Signing in..." | — | "Invalid email or password" | Authenticated redirected |
| Dashboard | Pulse ellipsis (×3) | "No data" (sales) | — | — |
| OrdersBoard | "Loading..." per column | "No orders" per column | "Connection lost..." | — |
| KitchenDisplay | "Loading..." per column | "No orders" per column | — | Urgent >15min red border |
| Tables | "Loading tables..." | TableMap empty state | Red status text | QR print fail toast |
| Menu | "Loading menu..." | "No menu items in this category." | — | `confirm()` on delete |
| Inventory | "Loading inventory..." | "No inventory items yet." | — | Restock validates >0 |
| Branches | "Loading branches..." | "No branches found" | Toast | Two-step deactivation |
| Users | "Loading users..." | "No users found" | Toast | Can't deactivate self |
| Reservations | "Loading reservations..." | "No reservations for this date" | Server error in modal | — |
| Reports | Per-section loading | Per-section "No data" | — | Branch compare restricted |
| Customer Menu | LoadingSkeleton | — | 404 or server error | Invalid QR token |

---

# PERMISSIONS MATRIX

| Page/Action | SUPER_ADMIN | BRANCH_MANAGER | WAITER | KITCHEN |
|-------------|-------------|----------------|--------|---------|
| Dashboard | ✓ | ✓ | — | — |
| Orders Board | ✓ | ✓ | ✓ | — |
| Start Preparing | ✓ | ✓ | — | ✓ |
| Mark Ready | ✓ | ✓ | — | ✓ |
| Mark Served | ✓ | ✓ | ✓ | — |
| Mark Paid | ✓ | ✓ | ✓ | — |
| Add Items to Order | ✓ | ✓ | ✓ | — |
| Cancel Order | ✓ | ✓ | — | — |
| Kitchen Display | ✓ | ✓ | — | ✓ |
| Tables View | ✓ | ✓ | ✓ | — |
| Tables Create/Edit | ✓ | ✓ | — | — |
| Tables Change Status | ✓ | ✓ | ✓ | — |
| Create Order | ✓ | ✓ | ✓ | — |
| Print QR | ✓ | ✓ | ✓ | — |
| Menu Management | ✓ | ✓ | — | — |
| Inventory | ✓ | ✓ | — | — |
| Reports | ✓ | ✓ | — | — |
| Branches | ✓ | — | — | — |
| Users | ✓ | ✓ (limited roles) | — | — |
| Reservations | ✓ | ✓ | ✓ | — |
| Branch Selector | ✓ | — | — | — |

---

# TECHNICAL DEBT

1. **BranchForm** uses manual `useState` + raw `safeParse` instead of react-hook-form (inconsistent with all other forms)
2. **BranchSelector** causes full page reload on branch change
3. **Menu prices display `$`** while Dashboard/Reports use EGP — currency inconsistency
4. **OrderCard** has inline role/permission logic that should be centralized
5. **Toast system** uses global singleton variable instead of React context
6. **DataTable** has no sorting, filtering, or pagination
7. **KitchenDisplay** does not use `<Layout />` — inconsistent with other authenticated pages
8. **No loading state in DataTable** — pages handle loading separately
9. **OrderForm and AddItemsModal** share ~90% identical code
10. **useOrdersSocket** connects independently per component (OrdersBoard + KitchenDisplay = 2 connections)
11. **JWT stored in localStorage** — XSS vulnerable (refresh token is in HttpOnly cookie though)
12. **BranchSelector** fetches via raw `apiClient.get()` instead of `branchService`
13. **"Something went wrong"** hardcoded in multiple files
14. **No TypeScript type files** exist in either app's `src/types/`

---

# REFACTORING OPPORTUNITIES

1. **Extract `MenuBrowser` shared component** — Duplicated menu grid + category tabs + cart in OrderForm and AddItemsModal
2. **Extract `ConfirmModal` shared component** — Cancel order, deactivate user, cancel reservation, deactivate branch all use same pattern
3. **Centralize order permission logic** — Role-based action visibility into single utility
4. **Add `loading` prop to DataTable** — Remove inline loading from each page
5. **Create form field wrapper components** — Input, Select, Textarea repeated identically across 7+ forms
6. **Move stock status logic to shared utility** — `getStockStatus()` duplicated in Dashboard and Inventory
7. **Remove page reload from BranchSelector** — Use context update instead
8. **Consolidate currency formatting** — One shared `formatCurrency()` (currently 2 copies)
9. **Add React error boundaries** — None exist
10. **Clean apiClient interceptor logic** — Branch param injection could be cleaner
11. **Remove direct apiClient usage outside services** — BranchSelector bypasses service layer
12. **Add pagination support** — No pagination anywhere
