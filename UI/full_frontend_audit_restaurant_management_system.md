# Frontend Documentation — Restaurant Management System (Production Audit)

## PROJECT OVERVIEW
The system consists of two React 19 applications: a full-featured **Admin Panel** for staff and a read-only **Customer Menu** for public use. The stack is built on Vite, TypeScript, Tailwind CSS 4, and TanStack React Query.

## ROUTING STRUCTURE

### Admin Panel (Authenticated)
- `/dashboard`: Main overview for Admins/Managers.
- `/orders`: Kanban board for order lifecycle management.
- `/tables`: Interactive table map and status management.
- `/menu`: CRUD management for menu items and categories.
- `/inventory`: Stock tracking and threshold alerts.
- `/reports`: (Lazy loaded) Sales and item analytics.
- `/branches`: (Super Admin only) Multi-branch management.
- `/users`: Staff account management.
- `/reservations`: Customer booking management.
- `/kitchen`: Specialized full-screen display for food preparation.

### Admin Panel (Unauthenticated)
- `/login`: Initial entry point.
- `/unauthorized`: 403 access denied page.

### Customer Menu (Public)
- `/menu/:qrToken`: Public menu view via QR code.

## USER ROLES
- **SUPER_ADMIN**: Full system access, multi-branch control.
- **BRANCH_MANAGER**: Full access within a specific branch.
- **WAITER**: Order creation, table management, service actions.
- **KITCHEN**: Order preparation and status updates.

## LAYOUTS

### Standard Layout (`Layout.tsx`)
- **Structure**: Fixed Sidebar (64px) + Header (16px) with Branch Selector + Scrollable Main Content (p-6).
- **Features**: Toast notification container, logout button, and nested route outlet.

### Kitchen Layout
- **Structure**: Self-contained full-screen page (`min-h-screen`, `bg-secondary-50`, `p-8`).
- **Deviations**: No sidebar, independent header.

### Public Layout (`MenuView.tsx`)
- **Structure**: Centered `max-w-3xl` container.
- **Features**: Header with branch name and table number.

## SHARED COMPONENTS

### UI Primitives
- **Badge**: Variants for success, danger, warning, neutral, and info.
- **Modal**: Multi-sized dialog with focus trapping and aria-labels.
- **DataTable**: Generic table with column renderers and empty state handling.
- **Toast**: Global singleton for success, error, and info alerts.

### Business Components
- **MenuBrowser**: Reusable category tabs + item grid + cart (shared by OrderForm and AddItemsModal).
- **ConfirmModal**: (Opportunity for extraction) Logic currently duplicated across several modules.

## SHARED HOOKS
- `useAuth`: JWT management (localStorage), role landing logic, and login/logout.
- `useOrdersSocket`: Real-time listeners for orders, status, and inventory alerts.
- `useElapsed`: Timer hook for order ticket aging (updates every 60s).

## SHARED SERVICES
- `apiClient`: Axios instance with Bearer token injection, branch parameter injection, and 401 interceptor for silent token refresh.

## SHARED UTILITIES
- `extractError`: Error message extraction from Axios responses.
- `decodeJwt` / `isTokenExpired`: JWT decoding and expiry validation.
- `formatCurrency`: (Note: Two copies exist in codebase) EGP formatting for financial data.

## DESIGN SYSTEM INVENTORY

### Color Palette
- **Primary**: `600` (Main), `700` (Hover), `50` (Active state).
- **Secondary**: `50` (BG), `200` (Borders), `500` (Muted text), `900` (Headings).
- **Semantic**: Green (Success), Red (Danger), Yellow (Warning), Blue (Info), Purple (Served), Emerald (Paid).

### Typography
- Headings: `text-2xl font-bold` / `text-lg font-semibold`.
- Body: `text-sm text-secondary-600`.
- Tables: `text-xs uppercase tracking-wider` (Headers).

---

# PAGES

## LOGIN
- **Route**: `/login`
- **Purpose**: Authenticate users and route to landing pages based on role.
- **Components**: `LoginCard`, `EmailInput`, `PasswordInput`, `SubmitButton`.
- **Logic**: 
  - `SUPER_ADMIN` / `BRANCH_MANAGER` → `/dashboard`
  - `WAITER` → `/tables`
  - `KITCHEN` → `/kitchen`
- **Validation**: Email format, Min 6 char password.

## DASHBOARD
- **Route**: `/dashboard`
- **Purpose**: Real-time business overview.
- **Components**: `StatCards`, `LowStockAlertsTable`.
- **Stat Cards**:
  - Active Orders: PENDING + PREPARING count.
  - Today's Sales: Total EGP and volume.
  - Inventory Alerts: Items below threshold.
- **APIs**: `GET /orders`, `GET /reports/daily-sales`, `GET /reports/stock-alerts`.

## ORDERS BOARD
- **Route**: `/orders`
- **Purpose**: Manage the order lifecycle via Kanban columns.
- **Columns**: PENDING, PREPARING, READY, SERVED.
- **Actions**:
  - Start Preparing (PENDING → PREPARING)
  - Mark Ready (PREPARING → READY)
  - Mark Served (READY → SERVED)
  - Mark Paid (SERVED → PAID)
  - Add Items (Cart Modal)
  - Cancel Order (Confirmation Modal)
- **Permissions**: Cancel restricted to Manager/SuperAdmin; Status shifts role-gated.

## TABLES
- **Route**: `/tables`
- **Purpose**: Visual table management and order initiation.
- **UI Elements**: Interactive Map (Grid), Status Legend (Dots), Action Panel.
- **Table States**:
  - AVAILABLE (Green): Can create order or reserve.
  - OCCUPIED (Red): Active order tracking.
  - RESERVED (Yellow): Reserved for guest.
- **APIs**: `GET /tables`, `PATCH /tables/:id/status`, `GET /tables/:id/qrcode`.

## KITCHEN DISPLAY
- **Route**: `/kitchen`
- **Purpose**: High-visibility queue for kitchen staff.
- **UI Elements**: Large `KitchenTicketCard`.
- **Logic**: Urgent indicator (>15m) with red border. Large text for quantities.
- **APIs**: `GET /orders`, `PUT /orders/:id/status`.

## MENU MANAGEMENT
- **Route**: `/menu`
- **Purpose**: Catalog control.
- **Form Fields**: Name, Description, Price, Category, Image URL, Ingredients Array.
- **Logic**: Availability toggle (Hide/Show), Category filtering.
- **Validation**: Ingredients array (Min 1), Positive price.

## INVENTORY
- **Route**: `/inventory`
- **Purpose**: Stock level tracking.
- **Logic**: `STOCK_STATUS` (Low < Threshold; Approaching <= Threshold * 1.5).
- **Actions**: Restock (Add quantity to current), Edit item.
- **APIs**: `GET /inventory`, `POST /inventory`, `PUT /inventory/:id`.

## RESERVATIONS
- **Route**: `/reservations`
- **Purpose**: Manage upcoming guest bookings.
- **Form Fields**: Name, Egyptian Phone (Regex: `01[0-2,5]{1}[0-9]{8}`), Guest Count (Max 20), Table Select, Future Date.
- **Logic**: Filter by date, table availability check.

---

# BUSINESS RULES

### Order Status Machine
1. **PENDING**: New order, awaiting kitchen.
2. **PREPARING**: In progress in kitchen.
3. **READY**: Food prepared, awaiting waiter.
4. **SERVED**: Delivered to table.
5. **PAID**: Transaction completed (Terminal state).
6. **CANCELLED**: Aborted (Terminal state).

### Permissions Matrix
| Action | Roles |
|--------|-------|
| Create Order | SUPER_ADMIN, BRANCH_MANAGER, WAITER |
| Kitchen Prep | SUPER_ADMIN, BRANCH_MANAGER, KITCHEN |
| Cancel Order | SUPER_ADMIN, BRANCH_MANAGER |
| Manage Menu | SUPER_ADMIN, BRANCH_MANAGER |
| Multi-Branch | SUPER_ADMIN |

---

# TECHNICAL DEBT & REFACTORING

1. **Code Duplication**: `OrderForm` and `AddItemsModal` share 90% logic; `MenuBrowser` should be extracted.
2. **Inconsistency**: `BranchForm` uses raw state/parsing while others use React Hook Form. Currency symbols vary between `$` and `EGP`.
3. **Performance**: Multiple socket connections created by independent components.
4. **Security**: JWT stored in localStorage (XSS risk); needs migration to memory state with refresh token cookie.
5. **UX**: `BranchSelector` triggers full window reload instead of state update.

# Missing Documentation
- **Unable to determine from current codebase**: Specific tax calculation logic (assumed to be server-side), detailed employee shift scheduling rules, and specific discount calculation logic.

---
*End of Audit. This document serves as the single source of truth for the upcoming UI redesign.*
