# Restaurant Management System — Multi-Branch Edition

> **Also available in [العربية](README.ar.md)**

A full-stack restaurant management system built as a **Modular Monolith** with two independent frontends. Supports multi-branch operations with role-based access control, real-time order tracking via Socket.io, per-table QR menus, inventory management, and reporting.

---

## 🧭 Table of Contents

- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [System Flow](#system-flow)
- [User Roles & Permissions](#user-roles--permissions)
- [Order Lifecycle](#order-lifecycle)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Database Setup](#database-setup)
  - [Running the System](#running-the-system)
  - [Demo Seed Data](#demo-seed-data)
- [Available Scripts](#available-scripts)
- [API Documentation](#api-documentation)
- [Testing](#testing)
- [Module Dependency Order](#module-dependency-order)

---

## Architecture Overview

```
                         ┌────────────────────────┐
                         │   Staff (Admin Panel)    │
                         └───────────┬─────────────┘
                                     │ HTTPS + WSS (JWT)
                                     ▼
         ┌───────────────────────────────────────────────────┐
         │              Express.js API (TypeScript)            │
         │  Routes → Middleware → Controller → Service → Prisma│
         └───────────┬───────────────────────────────┬────────┘
                      │                               │
                      ▼                               ▼
           ┌─────────────────────┐         ┌────────────────────┐
           │    PostgreSQL 16     │         │   Socket.io (Real- │
           │   (Source of Truth)  │         │   time Events)     │
           └─────────────────────┘         └────────────────────┘
                      ▲
                      │ HTTPS (Read-Only, No Auth)
                      │
                     ┌┴──────────────────────────────┐
                     │  Customer Menu App (via QR)    │
                     └───────────────┬────────────────┘
                                      │
                                      ▼
                          ┌────────────────────────┐
                          │  Customer (Anonymous)   │
                          │  Scans QR Code on Table │
                          └────────────────────────┘
```

The backend follows a **Layered Architecture**:

| Layer | Responsibility |
|---|---|
| **Route** | HTTP method + path binding, middleware stacking |
| **Middleware** | Authentication (JWT), Branch Scope isolation, Zod validation |
| **Controller** | Receives validated request, calls one Service, shapes response |
| **Service** | Business logic, Prisma transactions, state machine enforcement |
| **Data Access** | Prisma Client (`$transaction`, `findMany`, `aggregate`) |

Socket.io runs in parallel as an **Event Layer** for real-time order status updates (Kitchen ↔ Waitstaff).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL 16 + Prisma ORM |
| Validation | Zod (with `z.infer` for automatic TypeScript types) |
| Auth | JWT (Access: 15 min, Refresh: 7 days HttpOnly cookie) |
| Real-time | Socket.io with per-branch Rooms |
| Admin Panel | React 19, Vite, Tailwind CSS 4, React Router v6, TanStack React Query, Recharts |
| Customer Menu | React 19, Vite, Tailwind CSS 4, React Router v6 |
| Shared | `packages/shared-types` — Zod schemas shared between API and Admin Panel |
| Testing | Jest + Supertest (API), Vitest + React Testing Library (Frontends) |

---

## Project Structure

```
restaurant-management-system/
├── apps/
│   ├── api/                    # Backend — Express.js + TypeScript + Prisma
│   │   ├── prisma/
│   │   │   ├── schema.prisma   # Full database schema
│   │   │   └── seed-demo.ts    # Demo seed script
│   │   └── src/
│   │       ├── modules/        # Feature modules (auth, orders, menu, inventory...)
│   │       ├── middlewares/     # Auth, branchScope, errorHandler, validate
│   │       ├── config/         # env, prisma client, swagger
│   │       └── utils/          # AppError, helpers
│   ├── admin-panel/            # Frontend #1 — Staff dashboard (requires login)
│   │   └── src/
│   │       ├── pages/          # Route-level pages
│   │       ├── components/     # Reusable UI components
│   │       ├── services/       # API client functions
│   │       ├── hooks/          # useAuth, custom hooks
│   │       └── utils/          # error extraction, helpers
│   └── customer-menu/          # Frontend #2 — Public menu via QR (no auth)
│       └── src/
│           ├── pages/          # MenuView, NotFound
│           ├── components/     # MenuItemCard, CategoryTabs, LoadingSkeleton
│           └── services/       # publicMenuClient (simple fetch)
├── packages/
│   └── shared-types/           # Zod schemas shared across projects
├── docs/                       # Full documentation (PRD, Architecture, Plans, UseCases)
├── README.md                   # This file
├── README.ar.md                # Arabic version
└── AGENTS.md                   # AI assistant guidelines
```

---

## System Flow

### 1. Admin Panel (Staff)

```
Login → JWT issued → Sidebar adapts to role
  ├─ SUPER_ADMIN:    Branches, Users, Tables, Menu, Inventory, Orders, Kitchen, Reports
  ├─ BRANCH_MANAGER: Tables, Menu, Inventory, Orders, Kitchen, Reports
  ├─ WAITER:         Tables, Orders, Reservations
  └─ KITCHEN:        Kitchen (real-time order tickets)
```

### 2. Customer Menu Flow

```
1. Manager prints QR code from Tables page
2. Customer scans QR → opens http://localhost:5174/menu/:qrToken
3. Customer Menu App fetches public menu via GET /api/v1/menu/public/:qrToken
4. Customer browses menu by category (read-only, no login)
```

### 3. Real-time Updates (Socket.io)

- Kitchen starts preparing → status → PREPARING → broadcast to WAITERs in same branch
- Waiter marks SERVED → broadcast to KITCHEN
- Orders Board auto-updates without page refresh

---

## User Roles & Permissions

| Role | Scope | Capabilities |
|---|---|---|
| **SUPER_ADMIN** | All branches | Manage branches, users, inventory, menu, tables; view all reports; create/update/delete everything |
| **BRANCH_MANAGER** | Single branch | Manage branch inventory, menu, tables, orders; view branch reports |
| **WAITER** | Single branch | Create/edit orders, change table status, view menu, manage reservations |
| **KITCHEN** | Single branch | View incoming orders, update preparation status (PREPARING → READY) |
| **Customer** | — | View menu via QR code (anonymous, no login) |

---

## Order Lifecycle

```
PENDING ──► PREPARING ──► READY ──► SERVED ──► PAID
    │                                              ▲
    └──► CANCELLED (by Manager / Super Admin)      │
                                                    │
                              Revenue counted here ──┘
```

- **PENDING**: Order created, kitchen sees it
- **PREPARING**: Kitchen starts cooking
- **READY**: Food ready for serving
- **SERVED**: Food delivered to table
- **PAID**: Payment received → counted in revenue reports
- **CANCELLED**: Only during PENDING/PREPARING (Manager/Super Admin only)

---

## Getting Started

### Prerequisites

- **Node.js** >= 20
- **PostgreSQL** 16 (or Docker)
- **npm** 10+

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd restaurant-management-system

# Install all dependencies (workspaces)
npm install
```

### Database Setup

```bash
# Option A: Using Docker (recommended for development)
docker compose up -d

# Option B: Manual PostgreSQL
# Create a database named 'restaurant_db' and update apps/api/.env

# Run migrations
cd apps/api
npx prisma migrate dev --name init
```

### Running the System

You need **three terminals**:

```bash
# Terminal 1 — API Server (port 4000)
cd apps/api
npm run dev

# Terminal 2 — Admin Panel (port 5173)
cd apps/admin-panel
npm run dev

# Terminal 3 — Customer Menu (port 5174)
cd apps/customer-menu
npm run dev
```

Then open:
- **Admin Panel**: http://localhost:5173
- **Customer Menu** (via QR): http://localhost:5174/menu/:qrToken
- **API Docs** (Swagger): http://localhost:4000/api/v1/docs

### Demo Seed Data

```bash
cd apps/api
npm run prisma:seed:demo
```

Creates demo data for the **Main Branch Downtown**:

| Resource | Details |
|---|---|
| Branch | Main Branch Downtown |
| Users | `manager@demo.com`, `waiter@demo.com`, `kitchen@demo.com` (all: `demo123`) |
| Tables | 5 tables (1 OCCUPIED with sample order, 4 AVAILABLE) |
| Menu | 8 items across 4 categories (Appetizer, Main Course, Dessert, Beverage) |
| Inventory | 5 stock items (Chicken, Lettuce, Sauce, Pasta, Olive Oil) |
| Orders | 1 PENDING order at Table 1 (Spaghetti Bolognese x1, Garlic Bread x2) |
| Reservations | 2 upcoming reservations |

---

## Available Scripts

### Root

| Script | Description |
|---|---|
| `npm run dev` | Start API server |
| `npm run dev:api` | Start API server only |
| `npm run dev:admin` | Start Admin Panel only |
| `npm run dev:customer` | Start Customer Menu only |
| `npm run test:api` | Run API tests |
| `npm run test:admin` | Run Admin Panel tests |
| `npm run test:customer` | Run Customer Menu tests |
| `npm run typecheck` | TypeScript check on API |

### API (`apps/api`)

| Script | Description |
|---|---|
| `npm run dev` | Dev server with hot-reload |
| `npm test` | Run Jest tests |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npx prisma studio` | Database browser |
| `npx prisma migrate dev` | Create migration |
| `npm run prisma:seed:demo` | Seed demo data |

### Admin Panel (`apps/admin-panel`)

| Script | Description |
|---|---|
| `npm run dev` | Vite dev server (port 5173) |
| `npm test` | Vitest tests |
| `npm run build` | Production build |

### Customer Menu (`apps/customer-menu`)

| Script | Description |
|---|---|
| `npm run dev` | Vite dev server (port 5174) |
| `npm test` | Vitest tests |
| `npm run build` | Production build |

---

## API Documentation

Interactive Swagger docs available at `http://localhost:4000/api/v1/docs` when the API server is running.

### Key Endpoints

| Module | Method | Path | Auth |
|---|---|---|---|
| Auth | POST | `/api/v1/auth/login` | No |
| Auth | POST | `/api/v1/auth/refresh` | Cookie |
| Auth | POST | `/api/v1/auth/logout` | Cookie |
| Users | GET | `/api/v1/users` | JWT |
| Branches | GET | `/api/v1/branches` | JWT |
| Tables | GET | `/api/v1/tables` | JWT |
| Menu | GET | `/api/v1/menu/public/:qrToken` | No (public) |
| Menu | GET | `/api/v1/menu` | JWT |
| Orders | POST | `/api/v1/orders` | JWT |
| Inventory | GET | `/api/v1/inventory` | JWT |
| Reports | GET | `/api/v1/reports/revenue` | JWT |
| Socket.io | — | `/socket.io` | JWT (handshake) |

---

## Testing

```bash
# Run all tests
npm test -w apps/api         # API: 56+ tests (Jest + Supertest)
npm test -w apps/admin-panel  # Admin: 69+ tests (Vitest + RTL)
npm test -w apps/customer-menu # Customer: tests (Vitest + RTL)
```

### Test coverage includes:
- **Unit**: `isValidTransition()` state machine, service logic
- **Integration**: Full HTTP request/response cycles via Supertest
- **Component**: React component rendering, user interactions
- **Auth**: Login flow, token refresh, role-based access control
- **Branch isolation**: Cross-branch data leak prevention

---

## Module Dependency Order

The system was built following this strict module order (each depends on the previous):

```
Auth → Branches/Users → Inventory → Menu → Tables/QR → Orders → Socket.io → Reports
```

**Orders** is the most complex module (depends on Menu + Inventory + Tables). It was built last among operational modules.

---

## 📚 Documentation

All detailed documentation is in the [`docs/`](docs/) directory:

| Document | Description |
|---|---|
| [PRD (Arabic)](docs/Restaurant_Management_System_PRD.md) | Full product requirements |
| [PRD (English)](docs/Restaurant_Management_System_PRD_EN.md) | Full product requirements |
| [Architecture](docs/Architecture.md) | System architecture decisions |
| [Backend Plan](docs/Backend_Plan.md) | Backend implementation plan |
| [Frontend Plan](docs/Frontend_Plan.md) | Frontend implementation plan |
| [Use Cases](docs/UseCases.md) | 27 use cases covering all flows |

---

## 🌐 Also Available In

- **[العربية](README.ar.md)** — قراءة ملف README باللغة العربية
