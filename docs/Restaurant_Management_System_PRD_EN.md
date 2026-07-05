# Product Requirements Document (PRD)
## Restaurant Management System — Multi-Branch Edition

| Field | Detail |
|---|---|
| Project Name | Restaurant Management System |
| Version | v4.0 |
| Date | 2026-07-03 |
| Language | **TypeScript** (Backend + both Frontends, fully) |
| Backend | Node.js + Express.js |
| ORM | Prisma |
| Database | PostgreSQL |
| Validation | Zod |
| Frontend #1 | **Admin Panel** — React + TypeScript + Tailwind CSS (for staff: Manager, Waiter, Kitchen, Super Admin) |
| Frontend #2 | **Customer Menu App** — React + TypeScript + Tailwind CSS (a lightweight public app opened by scanning a QR code, no login required) |
| Real-time | Socket.io |
| Auth | JWT (Access + Refresh Tokens) |
| Status | Draft v4 — added detailed per-role frontend workflows (11.6–11.9) and formal use cases (16) |

---

## 1. Overview

A complete Backend + Admin Dashboard system for managing restaurant operations (or a **multi-branch restaurant chain**), covering: Orders, Tables, Inventory, Menu, Reservations, analytical Reports, an admin dashboard, real-time updates between kitchen and waitstaff over WebSocket, and a per-table QR Code that opens the menu directly for the customer.

### 1.1 Problem Statement
Managing restaurants manually or with fragmented tools leads to: inventory errors, reservation conflicts, slow communication between kitchen and floor, and no unified visibility into multi-branch performance.

### 1.2 Goal
Build an accurate, consistent Backend (Strong Consistency via Prisma Transactions), backed by a React dashboard for real-time operational and reporting visibility, and horizontally scalable to support multiple branches under a single management account (Multi-tenant per Branch).

### 1.3 Key Changes Since v1.0
| Item | v1.0 | v2.0 | v3.0 (current) |
|---|---|---|---|
| Database | MongoDB + Mongoose | PostgreSQL + Prisma | PostgreSQL + Prisma |
| Validation | Joi / express-validator | Zod | Zod (with TypeScript types inferred via `z.infer`) |
| Language | JavaScript (implicit) | JavaScript (implicit) | **TypeScript explicitly — Backend + both Frontends** |
| Frontend | None | React + Tailwind CSS (Admin Dashboard only) | **Two separate apps:** Admin Panel (private, for staff) + Customer Menu App (public, via QR) |
| Real-time | Not mentioned | Socket.io | Socket.io (unchanged) |
| Reports & Admin Panel | Optional | In Scope | In Scope |
| QR Code | Optional | In Scope | In Scope |
| Multi-Branch | Not mentioned | In Scope | In Scope |

> **Important clarification on the Frontend:** in v2.0, section 10.1 implicitly referenced a "public React page" for viewing the menu via QR without giving it a formal, independent structure — this was addressed in v3.0 by defining **two fully separate Frontend applications** within the Monorepo (see section 4.2 and section 11).

---

## 2. Target Users (User Roles)

| Role | Permissions | Scope |
|---|---|---|
| **Super Admin** | Manages all branches, users, global settings | All branches (Global) |
| **Branch Manager** | Manages a single branch: orders, tables, inventory, branch reports | Single branch |
| **Waiter/Staff** | Creates/updates orders, views table status | Single branch |
| **Kitchen Staff** | Receives orders in real time (Socket.io), updates preparation status | Single branch |
| **Customer** | Scans QR Code, views menu, reserves a table (no login) | Single branch |

> **Architectural note:** every user (except Super Admin) is tied to a `branchId`, and this isolation (Data Isolation) is enforced at the Middleware level on every DB query.

---

## 3. Scope

### 3.1 In Scope
- ✅ A complete Backend API using Express.js + Prisma + PostgreSQL
- ✅ Full data validation via Zod
- ✅ Database Schema: Branch, Menu, Orders, Tables, Reservations, Inventory, Users
- ✅ Business Logic: order processing, table-availability checks, automatic inventory deduction
- ✅ **Reports Module**: daily sales, low-stock alerts, top-selling items
- ✅ **Admin Panel** (Frontend #1): React + TypeScript + Tailwind — a dashboard for staff (Manager, Waiter, Kitchen, Super Admin), requires login
- ✅ **Customer Menu App** (Frontend #2): React + TypeScript + Tailwind — a public, read-only app, no login, opened by scanning the table's QR code
- ✅ **Socket.io**: real-time order-status updates between kitchen and waitstaff (inside the Admin Panel only)
- ✅ **QR Code per table**: directs the customer to the branch/table's Customer Menu App
- ✅ **Multi-Branch Support**: full per-branch data isolation + aggregated reports at the Super Admin level

### 3.2 Out of Scope for Now (future phases)
- ⛔ Online payment gateway (Stripe/Paymob integration)
- ⛔ A dedicated customer mobile app (currently replaced by a Web View via QR)
- ⛔ Loyalty and points program

---

## 4. Technical Architecture

### 4.1 Final Tech Stack

| Layer | Technology | Rationale |
|---|---|---|
| Language | **TypeScript 5.x** (Strict Mode enabled) across Backend and both Frontends | Type-safety from the Database (Prisma) all the way to the UI (React Props); errors caught at compile time, not runtime |
| Runtime | Node.js (v20+ LTS) | Stability and performance |
| Framework | Express.js v4.x (with `@types/express`) | Lightweight and flexible, broad middleware ecosystem |
| ORM | **Prisma** | Auto-generates TypeScript types from `schema.prisma` (`PrismaClient` mirrors the schema 1:1) |
| Database | **PostgreSQL 16** | Full ACID compliance, well-suited to complex relations (Multi-Branch, Orders↔Inventory) |
| Validation | **Zod** | Schema-first; types are inferred automatically via `z.infer<typeof schema>`, used directly as the request type without manually duplicating interfaces |
| Auth | JWT (Access 15min + Refresh 7d) + bcrypt | Security + stateless sessions |
| Real-time | **Socket.io** (with typed events via `Server<ClientToServerEvents, ServerToClientEvents>`) | Room support per branch/kitchen, polling fallback |
| Frontend #1 — Admin Panel | **React 18 + TypeScript + Tailwind CSS** | Staff dashboard, component-based, type-safe props |
| Frontend #2 — Customer Menu App | **React 18 + TypeScript + Tailwind CSS** (Vite, a separate and lighter build) | A fast-loading public app for mobile after scanning a QR code |
| State Management (Frontend) | React Query (TanStack Query) v5 — typed hooks | Caching and automatic sync with the API; response types inferred from shared Zod schemas |
| Charts (Reports UI) | Recharts (with `@types/recharts` when needed) | Charts for reports |
| QR Generation | The `qrcode` library (Node.js) + `@types/qrcode` | Dynamic QR generation per table |
| API Documentation | Swagger (OpenAPI 3.0) via `swagger-jsdoc` or auto-generated from Zod (`zod-to-openapi`) | Interactive docs kept in sync with the actual types |
| Testing | Jest + Supertest + `ts-jest` (Backend) / Vitest + React Testing Library (both Frontends) | Full coverage of business logic with type checking during tests |
| Deployment | Docker (multi-stage build: `tsc` build, then run the compiled JS) + Docker Compose (API + PostgreSQL + Redis) + PM2 | Unified Dev/Prod environment, smaller image size by separating the build stage from the run stage |
| Caching (optional, for performance) | Redis | Speeds up high-frequency menu queries |

> **Note on TypeScript in development:** `tsx` or `ts-node-dev` is used for direct execution during development (hot reload without manual compilation), while production relies on `tsc` to compile the code to JavaScript before running via `node dist/server.js` — this separates development speed from production performance.

### 4.2 Project Structure (Monorepo)

```
restaurant-management-system/
│
├── apps/
│   ├── api/                          # Express.js + TypeScript Backend
│   │   ├── src/
│   │   │   ├── config/               # env.ts, prisma.client.ts, socket.config.ts
│   │   │   ├── modules/
│   │   │   │   ├── auth/
│   │   │   │   ├── branches/
│   │   │   │   ├── menu/
│   │   │   │   ├── tables/
│   │   │   │   ├── orders/
│   │   │   │   ├── reservations/
│   │   │   │   ├── inventory/
│   │   │   │   └── reports/
│   │   │   │       # each module: controller.ts, service.ts, route.ts, schema.zod.ts
│   │   │   ├── middlewares/          # auth.ts, branchScope.ts, errorHandler.ts, validate.ts
│   │   │   ├── sockets/               # index.ts, events.types.ts
│   │   │   ├── types/                 # express.d.ts (extends Request with user/branchId)
│   │   │   ├── utils/                  # qrGenerator.ts, responseFormatter.ts
│   │   │   └── app.ts
│   │   ├── prisma/
│   │   │   ├── schema.prisma          # Prisma auto-generates types into node_modules/.prisma/client
│   │   │   └── migrations/
│   │   ├── tsconfig.json
│   │   └── server.ts
│   │
│   ├── admin-panel/                    # Frontend #1 — React + TypeScript + Tailwind (private, auth required)
│   │   ├── src/
│   │   │   ├── pages/                   # Dashboard.tsx, OrdersBoard.tsx, Tables.tsx, Inventory.tsx, Reports.tsx
│   │   │   ├── components/              # *.tsx
│   │   │   ├── hooks/                   # useOrdersSocket.ts, useAuth.ts (React Query, typed)
│   │   │   ├── services/                # apiClient.ts (axios + typed responses from shared Zod schemas)
│   │   │   ├── types/                   # reuse Backend types (via a shared package or copied types)
│   │   │   └── App.tsx
│   │   ├── tailwind.config.ts
│   │   └── tsconfig.json
│   │
│   └── customer-menu/                   # Frontend #2 — React + TypeScript + Tailwind (public, no auth)
│       ├── src/
│       │   ├── pages/
│       │   │   ├── MenuView.tsx          # the single core page: opened via /menu/:qrToken
│       │   │   └── NotFound.tsx          # shown when qrToken is invalid
│       │   ├── components/                # MenuItemCard.tsx, CategoryTabs.tsx
│       │   ├── services/                  # publicMenuClient.ts (calls only GET /menu/public/:qrToken)
│       │   └── App.tsx
│       ├── tailwind.config.ts
│       └── tsconfig.json
│
├── packages/
│   └── shared-types/                    # (optional but recommended) types and Zod schemas shared across the 3 apps
│       └── src/
│           ├── schemas/                  # the same Zod schemas used in the Backend
│           └── index.ts
│
├── docker-compose.yml
├── tsconfig.base.json                    # shared TS settings (strict, target, moduleResolution)
└── package.json                          # npm/pnpm Workspaces to manage the Monorepo
```

> **Why `packages/shared-types`?** Rather than duplicating Zod schema definitions in the Backend and the Admin Panel, they are defined once in a shared package and imported by both sides. This guarantees that client-side form validation matches the server's validation exactly and prevents any drift between the two — a common pattern in TypeScript Monorepos (npm/pnpm Workspaces + `tsconfig` Project References).

### 4.3 Layered Architecture (Backend)

```
Client / Admin Panel
   │
   ▼
Routes ──▶ Middleware (Auth → BranchScope → Zod Validation) ──▶ Controller
                                                                    │
                                                                    ▼
                                                                 Service (Business Logic)
                                                                    │
                                                                    ▼
                                                          Prisma Client (Transactions)
                                                                    │
                                                                    ▼
                                                              PostgreSQL
                                                                    │
                                                    (in parallel) Socket.io Emit → Kitchen/Waiter Rooms
```

---

## 5. Database Schema (Prisma Schema)

> Note the addition of `branchId` on every model tied to operations, to guarantee **Multi-Branch Data Isolation**.

```prisma
// schema.prisma

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum UserRole {
  SUPER_ADMIN
  BRANCH_MANAGER
  WAITER
  KITCHEN
}

enum TableStatus {
  AVAILABLE
  OCCUPIED
  RESERVED
}

enum OrderStatus {
  PENDING
  PREPARING
  READY
  SERVED
  PAID
  CANCELLED
}

enum ReservationStatus {
  CONFIRMED
  CANCELLED
  COMPLETED
}

model Branch {
  id           String        @id @default(uuid())
  name         String
  address      String
  phone        String
  isActive     Boolean       @default(true)
  createdAt    DateTime      @default(now())

  users        User[]
  tables       Table[]
  menuItems    MenuItem[]
  orders       Order[]
  reservations Reservation[]
  inventory    InventoryItem[]
}

model User {
  id           String   @id @default(uuid())
  name         String
  email        String   @unique
  passwordHash String
  role         UserRole
  branchId     String?           // NULL only for the SUPER_ADMIN role
  branch       Branch?  @relation(fields: [branchId], references: [id])
  createdAt    DateTime @default(now())

  @@index([branchId])
}

model MenuItem {
  id             String    @id @default(uuid())
  branchId       String
  branch         Branch    @relation(fields: [branchId], references: [id])
  name           String
  description    String?
  price          Decimal   @db.Decimal(10, 2)
  category       String
  isAvailable    Boolean   @default(true)
  imageUrl       String?
  ingredients    MenuItemIngredient[]
  orderItems     OrderItem[]
  createdAt      DateTime  @default(now())

  @@index([branchId])
}

model InventoryItem {
  id                 String   @id @default(uuid())
  branchId           String
  branch             Branch   @relation(fields: [branchId], references: [id])
  itemName           String
  unit               String
  quantityInStock    Decimal  @db.Decimal(10, 2)
  reorderThreshold   Decimal  @db.Decimal(10, 2)
  supplier           String?
  lastRestockedAt    DateTime?
  usedIn             MenuItemIngredient[]

  @@index([branchId])
}

model MenuItemIngredient {
  id              String        @id @default(uuid())
  menuItemId      String
  menuItem        MenuItem      @relation(fields: [menuItemId], references: [id])
  inventoryItemId String
  inventoryItem   InventoryItem @relation(fields: [inventoryItemId], references: [id])
  quantityUsed    Decimal       @db.Decimal(10, 2)

  @@unique([menuItemId, inventoryItemId])
}

model Table {
  id             String       @id @default(uuid())
  branchId       String
  branch         Branch       @relation(fields: [branchId], references: [id])
  tableNumber    Int
  capacity       Int
  status         TableStatus  @default(AVAILABLE)
  qrCodeUrl      String?      // URL of the generated QR image
  qrToken        String       @unique @default(uuid()) // used inside the QR link
  orders         Order[]
  reservations   Reservation[]

  @@unique([branchId, tableNumber])
}

model Order {
  id             String      @id @default(uuid())
  branchId       String
  branch         Branch      @relation(fields: [branchId], references: [id])
  tableId        String
  table          Table       @relation(fields: [tableId], references: [id])
  waiterId       String?
  items          OrderItem[]
  status         OrderStatus @default(PENDING)
  totalAmount    Decimal     @db.Decimal(10, 2)
  paymentStatus  String      @default("UNPAID")
  createdAt      DateTime    @default(now())
  updatedAt      DateTime    @updatedAt

  @@index([branchId, status])
}

model OrderItem {
  id          String   @id @default(uuid())
  orderId     String
  order       Order    @relation(fields: [orderId], references: [id])
  menuItemId  String
  menuItem    MenuItem @relation(fields: [menuItemId], references: [id])
  quantity    Int
  unitPrice   Decimal  @db.Decimal(10, 2)
  notes       String?
}

model Reservation {
  id               String             @id @default(uuid())
  branchId         String
  branch           Branch             @relation(fields: [branchId], references: [id])
  tableId          String
  table            Table              @relation(fields: [tableId], references: [id])
  customerName     String
  phoneNumber      String
  numberOfGuests   Int
  reservationDate  DateTime
  status           ReservationStatus  @default(CONFIRMED)
  createdAt        DateTime           @default(now())

  @@index([branchId, tableId, reservationDate])
}
```

> **Technical note:** `Decimal` is used instead of `Float` to avoid rounding errors in financial calculations (price, quantity) — a baseline requirement in any financial system.

---

## 6. Validation Layer (Zod Validation Schemas)

Every endpoint passes through `Middleware: validate(schema)`, which uses Zod to validate before reaching the Controller.

```ts
// modules/orders/schema.zod.ts
import { z } from "zod";

export const createOrderSchema = z.object({
  body: z.object({
    tableId: z.string().uuid(),
    items: z.array(
      z.object({
        menuItemId: z.string().uuid(),
        quantity: z.number().int().positive(),
        notes: z.string().max(200).optional(),
      })
    ).min(1, "The order must contain at least one item"),
  }),
});

export const updateOrderStatusSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    status: z.enum(["PENDING", "PREPARING", "READY", "SERVED", "PAID", "CANCELLED"]),
  }),
});

// Types are inferred automatically from the schema, instead of duplicating a manual interface
export type CreateOrderInput = z.infer<typeof createOrderSchema>["body"];
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
```

```ts
// modules/reservations/schema.zod.ts
import { z } from "zod";

export const createReservationSchema = z.object({
  body: z.object({
    branchId: z.string().uuid(),
    tableId: z.string().uuid(),
    customerName: z.string().min(2),
    phoneNumber: z.string().regex(/^01[0-2,5]{1}[0-9]{8}$/, "Invalid phone number"),
    numberOfGuests: z.number().int().min(1).max(20),
    reservationDate: z.coerce.date().refine((d: Date) => d > new Date(), "The date must be in the future"),
  }),
});

export type CreateReservationInput = z.infer<typeof createReservationSchema>["body"];
```

```ts
// middlewares/validate.ts
import { Request, Response, NextFunction } from "express";
import { AnyZodObject, ZodError } from "zod";

export const validate =
  (schema: AnyZodObject) =>
  (req: Request, res: Response, next: NextFunction): void => {
    try {
      schema.parse({ body: req.body, params: req.params, query: req.query });
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          success: false,
          message: "Validation Error",
          errors: err.errors.map((e) => ({ field: e.path.join("."), message: e.message })),
        });
        return;
      }
      next(err);
    }
  };
```

> **The engineering value of `z.infer`:** instead of manually writing `interface CreateOrderInput { tableId: string; items: {...}[] }` (which can drift from the actual schema over time), the type is extracted directly from the Zod definition itself — any change to the validation rules automatically updates the type everywhere it's used (Controller, Service). This is a single source of truth.

---

## 7. API Requirements

> **Base URL:** `/api/v1`
> **Auth Header:** `Authorization: Bearer <JWT>`
> **Branch Scoping:** `branchId` is extracted automatically from the token for every role except `SUPER_ADMIN` (passed via the `?branchId=` query param)

### 7.1 Authentication
| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a user (Admin only) |
| POST | `/auth/login` | Log in |
| POST | `/auth/refresh` | Refresh the token |

### 7.2 Branches (Multi-Branch)
| Method | Endpoint | Description | Permission |
|---|---|---|---|
| POST | `/branches` | Create a new branch | Super Admin |
| GET | `/branches` | List all branches | Super Admin |
| GET | `/branches/:id/summary` | Branch performance summary (orders, sales) | Super Admin / Branch Manager |
| PUT | `/branches/:id` | Update branch details | Super Admin |

### 7.3 Menu APIs
| Method | Endpoint | Description |
|---|---|---|
| GET | `/menu?branchId=` | View a specific branch's menu |
| GET | `/menu/public/:qrToken` | **View the menu for a customer via QR (no login)** |
| POST | `/menu` | Add a menu item |
| PUT | `/menu/:id` | Update a menu item |
| DELETE | `/menu/:id` | Delete a menu item |

### 7.4 Tables & QR Code
| Method | Endpoint | Description |
|---|---|---|
| GET | `/tables?branchId=` | View tables and their status |
| POST | `/tables` | Add a table (auto-generates `qrToken` + `qrCodeUrl`) |
| GET | `/tables/:id/qrcode` | Download the printable QR image (PNG/SVG) |
| PUT | `/tables/:id/status` | Update table status |

### 7.5 Reservation APIs
| Method | Endpoint | Description |
|---|---|---|
| POST | `/reservations` | Create a reservation (checks for time conflicts) |
| GET | `/reservations?branchId=` | List reservations |
| PUT | `/reservations/:id/cancel` | Cancel a reservation |

### 7.6 Order APIs
| Method | Endpoint | Description |
|---|---|---|
| POST | `/orders` | Create an order (emits `order:new` via Socket.io to the kitchen room) |
| GET | `/orders?branchId=&status=` | List orders |
| GET | `/orders/:id` | Order details |
| PUT | `/orders/:id/status` | Update status (emits `order:statusUpdated`) |
| DELETE | `/orders/:id` | Cancel an order |

### 7.7 Inventory APIs
| Method | Endpoint | Description |
|---|---|---|
| GET | `/inventory?branchId=` | View inventory |
| POST | `/inventory` | Add an item |
| PUT | `/inventory/:id` | Update/restock |
| GET | `/inventory/alerts?branchId=` | Items below the reorder threshold |

### 7.8 Reports APIs
| Method | Endpoint | Description |
|---|---|---|
| GET | `/reports/daily-sales?branchId=&date=` | Total daily sales |
| GET | `/reports/top-items?branchId=&range=` | Top-selling items |
| GET | `/reports/stock-alerts?branchId=` | Low-stock alerts |
| GET | `/reports/branches-comparison` | Branch performance comparison (Super Admin only) |

---

## 8. Detailed Business Logic

### 8.1 Order Processing Flow — via a Prisma Transaction

```ts
// modules/orders/service.ts
import { PrismaClient, Prisma } from "@prisma/client";
import { AppError } from "../../utils/AppError";
import { CreateOrderInput } from "./schema.zod";

const prisma = new PrismaClient();

interface CreateOrderParams {
  branchId: string;
  tableId: string;
  items: CreateOrderInput["items"];
  waiterId?: string;
}

async function createOrder({ branchId, tableId, items, waiterId }: CreateOrderParams) {
  return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    // 1. Validate the table
    const table = await tx.table.findUnique({ where: { id: tableId } });
    if (!table || table.branchId !== branchId) throw new AppError(404, "Table not found");

    let totalAmount = 0;
    const orderItemsData: Prisma.OrderItemCreateWithoutOrderInput[] = [];

    for (const item of items) {
      const menuItem = await tx.menuItem.findUnique({
        where: { id: item.menuItemId },
        include: { ingredients: { include: { inventoryItem: true } } },
      });
      if (!menuItem || !menuItem.isAvailable) {
        throw new AppError(400, `Item unavailable: ${item.menuItemId}`);
      }

      // 2. Check stock for every ingredient
      for (const ing of menuItem.ingredients) {
        const required = ing.quantityUsed.toNumber() * item.quantity;
        if (ing.inventoryItem.quantityInStock.lt(required)) {
          throw new AppError(409, `Insufficient stock: ${ing.inventoryItem.itemName}`);
        }
      }

      // 3. Deduct stock (atomic, within the same transaction)
      for (const ing of menuItem.ingredients) {
        await tx.inventoryItem.update({
          where: { id: ing.inventoryItemId },
          data: { quantityInStock: { decrement: ing.quantityUsed.toNumber() * item.quantity } },
        });
      }

      totalAmount += Number(menuItem.price) * item.quantity;
      orderItemsData.push({
        menuItem: { connect: { id: item.menuItemId } },
        quantity: item.quantity,
        unitPrice: menuItem.price,
        notes: item.notes,
      });
    }

    // 4. Create the order and update the table's status
    const order = await tx.order.create({
      data: {
        branchId,
        tableId,
        waiterId,
        totalAmount,
        items: { create: orderItemsData },
      },
      include: { items: true },
    });

    await tx.table.update({ where: { id: tableId }, data: { status: "OCCUPIED" } });

    return order;
  });
}
```

> **A precise note:** `Decimal` fields in Prisma (such as `quantityUsed`, `quantityInStock`) are represented as `Prisma.Decimal`, not a plain `number` — so they must be handled through their own methods (`.toNumber()`, `.lt()`, `.gte()`) rather than direct arithmetic (`<`, `+`), to avoid precision loss in financial operations. This is a subtle distinction that TypeScript surfaces on its own: the compiler blocks any incorrect comparison or arithmetic on the `Decimal` type before the code ever runs.

> **Why a Prisma `$transaction`?** It guarantees that the inventory deduction and order creation either both happen or neither happens (atomicity) — if any step fails (e.g., stock runs out mid-operation), the entire transaction is rolled back automatically. This is the scientifically correct solution to the race-condition problem when two orders for the same item are created concurrently.

### 8.2 Table Availability and Reservation Conflict Check (Time Overlap Check)

```ts
// modules/reservations/service.ts
interface ReservationConflictParams {
  tableId: string;
  reservationDate: Date;
  durationMinutes?: number;
}

async function checkReservationConflict({
  tableId,
  reservationDate,
  durationMinutes = 120,
}: ReservationConflictParams): Promise<boolean> {
  const start = new Date(reservationDate);
  const end = new Date(start.getTime() + durationMinutes * 60_000);

  const conflict = await prisma.reservation.findFirst({
    where: {
      tableId,
      status: "CONFIRMED",
      reservationDate: { gte: new Date(start.getTime() - durationMinutes * 60_000), lt: end },
    },
  });

  return conflict !== null;
}
```

### 8.3 Automatic Inventory Updates + Low-Stock Alerts
- The deduction happens **within the same transaction** used for order creation (see 8.1).
- After every deduction, a separate service (`inventory.service.ts`) checks: `if (quantityInStock < reorderThreshold)` → it inserts a record into the alerts table (or emits an Event via Socket.io to the `branch:{id}:admin` room).
- A **Cron Job** (`node-cron`, running hourly) scans every inventory item across all branches and compiles an up-to-date `stock-alerts` report.

### 8.4 Order Status State Machine
```
PENDING → PREPARING → READY → SERVED → PAID
    ↓
CANCELLED (allowed only before PREPARING)
```
This transition is enforced via an `isValidTransition(currentStatus, newStatus)` function in the Service Layer; any invalid transition attempt returns `422 Unprocessable Entity`.

---

## 9. Socket.io — Real-Time Layer

### 9.1 Design (Rooms Strategy)
Each branch has its own independent namespace/room to guarantee data isolation between branches:

```ts
// sockets/events.types.ts
export interface ServerToClientEvents {
  "order:new": (payload: { orderId: string; tableNumber: number; items: unknown[] }) => void;
  "order:statusUpdated": (payload: { orderId: string; newStatus: string }) => void;
  "inventory:lowStock": (payload: { itemName: string; quantityInStock: number; threshold: number }) => void;
  "table:statusChanged": (payload: { tableId: string; status: string }) => void;
}

export interface SocketAuthPayload {
  branchId: string;
  role: "SUPER_ADMIN" | "BRANCH_MANAGER" | "WAITER" | "KITCHEN";
}
```

```ts
// sockets/index.ts
import { Server, Socket } from "socket.io";
import { ServerToClientEvents, SocketAuthPayload } from "./events.types";

export function registerSocketHandlers(io: Server<{}, ServerToClientEvents>): void {
  io.on("connection", (socket: Socket) => {
    const { branchId, role } = socket.handshake.auth as SocketAuthPayload; // already verified via the JWT middleware

    socket.join(`branch:${branchId}`);
    if (role === "KITCHEN") socket.join(`branch:${branchId}:kitchen`);
    if (role === "WAITER") socket.join(`branch:${branchId}:waiters`);
  });
}
```

> **The value of typed events:** defining `ServerToClientEvents` makes `io.to(room).emit("order:new", payload)` fully checked by the compiler — any mistake in the event name or the payload's shape (e.g., forgetting the `tableNumber` field) shows up immediately at write time, not after real-time updates fail in production.

### 9.2 Event Contract

| Event | Emitter | Recipient (Room) | Payload |
|---|---|---|---|
| `order:new` | Server (after order creation) | `branch:{id}:kitchen` | `{ orderId, tableNumber, items }` |
| `order:statusUpdated` | Server | `branch:{id}:waiters`, `branch:{id}:kitchen` | `{ orderId, newStatus }` |
| `inventory:lowStock` | Server | `branch:{id}:admin` | `{ itemName, quantityInStock, threshold }` |
| `table:statusChanged` | Server | `branch:{id}` | `{ tableId, status }` |

### 9.3 Full End-to-End Flow Example
1. The waiter sends `POST /orders` → the Prisma transaction succeeds.
2. The Controller calls `io.to('branch:{id}:kitchen').emit('order:new', payload)`.
3. The kitchen screen (React) receives the event immediately via the `useSocket` hook and displays the order without a refresh.
4. The kitchen updates the status to `READY` → `PUT /orders/:id/status` → emits `order:statusUpdated` to the waiters' room.

---

## 10. QR Code Per Table

### 10.1 Generation Mechanism
- When a new `Table` is created, a `qrToken` (a unique UUID) is generated automatically via Prisma's `@default(uuid())`.
- The `GET /tables/:id/qrcode` endpoint uses the `qrcode` library:

```ts
// utils/qrGenerator.ts
import QRCode from "qrcode";

async function generateTableQR(qrToken: string): Promise<Buffer> {
  const publicMenuUrl = `${process.env.CUSTOMER_MENU_APP_URL}/menu/${qrToken}`;
  return await QRCode.toBuffer(publicMenuUrl, { type: "png", width: 400 });
}
```

- The QR code specifically points to **Frontend #2 (Customer Menu App)** — a React + TypeScript app completely independent of the Admin Panel (see sections 4.2 and 11.2). Its single page, `MenuView.tsx`, calls `GET /menu/public/:qrToken` with no authentication, which returns the menu belonging to the branch tied to that table (`branchId` is derived from `qrToken` via a join with the `Table` table).

### 10.2 Security Considerations
- `qrToken` is random (UUID v4) and unguessable — the sequential `tableId` is never used directly, to prevent enumeration attacks.
- The public menu endpoint is **read-only only**; no write operation is permitted (e.g., placing an order directly from the customer app is out of scope for now — see section 3.2).

---

## 11. Frontend Applications

The project has **two completely separate Frontend applications** (each React 18 + TypeScript + Tailwind CSS, but with radically different scope and authentication) — there is no single Frontend that serves every purpose:

| | **Frontend #1: Admin Panel** | **Frontend #2: Customer Menu App** |
|---|---|---|
| Audience | Restaurant staff (Waiter, Kitchen, Manager, Super Admin) | The restaurant's customer (anonymous) |
| Authentication | Required (JWT) | **No authentication at all** |
| Entry point | Login via a fixed link (`admin.restaurant.com`) | Scanning the QR code on the table (`menu.restaurant.com/menu/:qrToken`) |
| Number of pages | 8 pages (Dashboard, Orders, Tables...) | One core page (`MenuView`) + an error page |
| Real-time connection | Socket.io (real-time Orders Board) | **None** — purely read-only, no WebSocket needed |
| Bundle size | Larger (a full app with multiple permission levels) | Deliberately smaller (separate build, fast load on the customer's phone) |
| Write operations | Full (CRUD across all resources) | **Fully forbidden** — a single call only: `GET /menu/public/:qrToken` |

> **Why two separate apps rather than one app with a public page?** Separating the builds prevents any admin-related code or route (even if auth-protected) from leaking into the bundle loaded on the customer's phone, and it reduces the first-load time for the public menu — an important standard for a fast user experience over mobile networks inside the restaurant.

### 11.1 Frontend #1 — Admin Panel: Core Pages
| Page | Description | Available to |
|---|---|---|
| **Dashboard** | Real-time stats (active orders, today's sales, inventory alerts) | All roles (content varies by role) |
| **Orders Board** | A Kanban view of orders (Pending/Preparing/Ready/Served) with real-time updates via Socket.io | Waiter, Kitchen, Manager |
| **Tables** | A table map + status + QR generation/printing | Manager, Waiter |
| **Menu Management** | Full CRUD for menu items and ingredients | Manager, Super Admin |
| **Inventory** | Inventory view + low-stock alerts (red highlight for items below threshold) | Manager |
| **Reports** | Recharts: daily sales (line chart), top-selling items (bar chart) | Manager, Super Admin |
| **Branches Overview** | Compares performance across all branches on one screen | **Super Admin only** |
| **Users & Roles** | Manages staff and their permissions | Super Admin, Manager (limited) |

### 11.2 Frontend #2 — Customer Menu App: Details
- Effectively a single page: `MenuView.tsx` at the route `/menu/:qrToken`.
- On load: it calls `GET /menu/public/:qrToken` once, displays items grouped by `category` (tabs), with no complex state (React Query isn't really needed here — a simple `useEffect` + `useState` pair suffices since the data is read-only and rarely re-fetched).
- An invalid or expired `qrToken` (e.g., a deleted table) → redirects to `NotFound.tsx` with a clear message for the customer.
- Contains no protected route, no login, and no local state tied to a specific user.

### 11.3 Frontend #1 (Admin Panel) Architecture
```
React 18 (Vite) + TypeScript + Tailwind CSS
   │
   ├── TanStack React Query (typed) → manages all server state (fetch/cache/invalidate)
   ├── Socket.io-client (typed events) → a useOrdersSocket() hook dedicated to every real-time page
   ├── React Router v6 → splits routes by role (protected routes + role guards)
   └── Zod schemas imported from packages/shared-types → client-side form validation that exactly matches the Backend's rules
```

### 11.4 Real-Time Update Hook Example (TypeScript)
```tsx
// admin-panel/src/hooks/useOrdersSocket.ts
import { useEffect } from "react";
import { io, Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import type { ServerToClientEvents } from "@shared/sockets/events.types";

interface UseOrdersSocketParams {
  branchId: string;
  token: string;
}

export function useOrdersSocket({ branchId, token }: UseOrdersSocketParams): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket: Socket<ServerToClientEvents> = io(import.meta.env.VITE_SOCKET_URL, {
      auth: { branchId, token },
    });

    socket.on("order:new", () => {
      queryClient.invalidateQueries({ queryKey: ["orders", branchId] });
    });
    socket.on("order:statusUpdated", () => {
      queryClient.invalidateQueries({ queryKey: ["orders", branchId] });
    });

    return () => {
      socket.disconnect();
    };
  }, [branchId, token, queryClient]);
}
```

### 11.5 Frontend #2 (Customer Menu App) Page Example — Deliberately Minimal
```tsx
// customer-menu/src/pages/MenuView.tsx
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { fetchPublicMenu } from "../services/publicMenuClient";
import type { PublicMenuResponse } from "../types";

export default function MenuView(): JSX.Element {
  const { qrToken } = useParams<{ qrToken: string }>();
  const [menu, setMenu] = useState<PublicMenuResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!qrToken) return;
    fetchPublicMenu(qrToken)
      .then(setMenu)
      .catch(() => setError("This table doesn't exist, or the link is invalid"));
  }, [qrToken]);

  if (error) return <p className="text-center text-red-600 mt-10">{error}</p>;
  if (!menu) return <p className="text-center mt-10">Loading the menu...</p>;

  return (
    <div className="max-w-md mx-auto p-4">
      <h1 className="text-xl font-bold mb-4">{menu.branchName}</h1>
      {/* Items displayed by category — no Auth or write operation needed here */}
    </div>
  );
}
```

### 11.6 Role-Based Route Guards

All three roles (Branch Manager, Waiter, Kitchen) enter through the same Frontend #1 app, but `React Router v6` renders different routes based on the `role` extracted from the JWT after login:

```tsx
// admin-panel/src/routes/ProtectedRoute.tsx
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

type Role = "SUPER_ADMIN" | "BRANCH_MANAGER" | "WAITER" | "KITCHEN";

interface ProtectedRouteProps {
  allowedRoles: Role[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps): JSX.Element {
  const { user } = useAuth(); // { role: Role, branchId: string } decoded from the JWT

  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) return <Navigate to="/unauthorized" replace />;

  return <Outlet />; // allows the nested routes to render
}
```

```tsx
// admin-panel/src/App.tsx (route definitions)
<Route element={<ProtectedRoute allowedRoles={["BRANCH_MANAGER", "SUPER_ADMIN"]} />}>
  <Route path="/inventory" element={<Inventory />} />
  <Route path="/reports" element={<Reports />} />
  <Route path="/users" element={<UsersManagement />} />
</Route>

<Route element={<ProtectedRoute allowedRoles={["WAITER", "BRANCH_MANAGER", "SUPER_ADMIN"]} />}>
  <Route path="/tables" element={<Tables />} />
  <Route path="/orders" element={<OrdersBoard />} />
</Route>

<Route element={<ProtectedRoute allowedRoles={["KITCHEN", "BRANCH_MANAGER", "SUPER_ADMIN"]} />}>
  <Route path="/kitchen" element={<KitchenDisplay />} />
</Route>
```

> **A precise security note:** this guard on the frontend is UX only (it prevents rendering, not actual data access). Real protection remains on the Backend via `authMiddleware` + `branchScope` (section 4.3) — any API request from a user with an unauthorized role is rejected with `403 Forbidden` regardless of what the frontend renders. **Client-side permission checks must never be relied on as the sole protection layer.**

### 11.7 Detailed Comparison Table Per Role

| | **Branch Manager** | **Waiter/Staff** | **Kitchen Staff** |
|---|---|---|---|
| **Default landing screen** | `/dashboard` (branch overview) | `/tables` (table map) | `/kitchen` (a display of incoming orders only) |
| **Available routes** | Everything except `/branches` (Super Admin only) | `/tables`, `/orders` | `/kitchen` only (a simplified screen without the full sidebar) |
| **Write permissions** | Full CRUD: Menu, Inventory, Users (limited), edit/cancel any order | Create an order, add items to an open order, update table status | Update order status only (`PREPARING` → `READY`) |
| **Socket.io rooms joined** | `branch:{id}` (all events) + `branch:{id}:admin` (inventory alerts) | `branch:{id}:waiters` | `branch:{id}:kitchen` |
| **Events received** | All: `order:new`, `order:statusUpdated`, `inventory:lowStock`, `table:statusChanged` | `order:statusUpdated`, `table:statusChanged` | `order:new` only |
| **Main UI component** | `Dashboard.tsx` + Recharts + a fully editable Kanban board | `TableMap.tsx` (interactive grid) + `OrderForm.tsx` | `KitchenTicketList.tsx` (large cards, no financial details) |

### 11.8 Detailed End-to-End Workflow Per Role

**Waiter/Staff:**
1. Opens `/tables` → sees `TableMap.tsx` built from `useQuery(["tables", branchId], fetchTables)` (React Query, short cache time since status changes quickly).
2. Taps an `AVAILABLE` table → opens `OrderForm.tsx` (a modal) showing the menu (`useQuery(["menu", branchId])`) filtered to `isAvailable: true`.
3. Builds the order (a local cart via a simple `useState<CartItem[]>` inside the component — no need for global state, since the cart is temporary per individual order).
4. Taps "Submit" → a React Query `useMutation` calls `POST /orders`.
5. On success: `queryClient.invalidateQueries(["tables"])` updates the table's color to `OCCUPIED` immediately, and navigates automatically to `/orders`.
6. No further action is needed: the `order:statusUpdated` event (emitted by the Backend when the kitchen changes the status) arrives at the `branch:{id}:waiters` room via `useOrdersSocket` (section 11.4), so the order card in `OrdersBoard.tsx` updates automatically without a refresh or polling.

**Kitchen Staff:**
1. Opens `/kitchen` → a screen deliberately kept simple (full-screen, large text, no prices — the kitchen doesn't need financial data; the **Principle of Least Privilege applied to data display**, not just to permissions).
2. When the waiter creates a new order, the server broadcasts `order:new` only to `branch:{id}:kitchen` (not the whole branch) — this room-splitting design matters directly here: the kitchen isn't flooded with events irrelevant to it, such as `inventory:lowStock`.
3. `KitchenTicketList.tsx` listens for the event and adds a new ticket to the top of the list immediately (optimistic UI, without waiting for a refetch).
4. When preparation is complete, tapping "Ready" → `PUT /orders/:id/status { status: "READY" }` via a simple `useMutation` (no form, just one button per allowed next status per the state machine in section 8.4).
5. This emits `order:statusUpdated`, which reaches both the waiter (`branch:{id}:waiters`) and the kitchen itself (a local confirmation of the send).

**Branch Manager:**
- The broadest permissions after Super Admin: sees everything the waiter and kitchen see, **plus** `Dashboard`, `Menu Management`, `Inventory`, `Reports`.
- The key difference: `Dashboard.tsx` aggregates data from multiple endpoints in parallel via `useQueries` (React Query's plural form for concurrent multi-requests) instead of a single query, since the screen shows active order count, today's total sales, and inventory alerts all at once.
- They are the only user (at the branch level) who receives `inventory:lowStock` directly on their screen via the `branch:{id}:admin` room, so an instant toast/notification appears without needing to manually open the Inventory page.
- They have the permission to **edit/cancel** an order even if they didn't create it (a waiter cannot cancel an order once it's `PREPARING`, for instance, but the Manager has that override — this permission difference is enforced at the Backend level inside `isValidTransition()`, not merely by hiding the button in the UI).

### 11.9 Design Decision: Why Separate Rooms Instead of a General Broadcast?

If `io.to(branch:{id}).emit(...)` were used for every event instead of splitting into sub-rooms (`:kitchen`, `:waiters`, `:admin`), every screen (even the simplified kitchen screen) would receive every event and be forced to filter them client-side — wasting bandwidth on a network that may be weak inside the kitchen, and needlessly complicating the frontend's logic. The current design (rooms split on the server side) keeps every client app "blind" to events that don't concern it in the first place — filtering happens at the source, not the destination, a general design principle in messaging systems (**Filter at the Source, Not at the Sink**).

---

## 12. Non-Functional Requirements

| Requirement | Detail |
|---|---|
| **Security** | bcrypt for passwords, Helmet.js, rate limiting, per-branch data isolation (row-level scoping via `branchId` on every query), CORS restricted to the Admin Panel's domain |
| **Performance** | Indexing (`@@index`) on `branchId`, `status`, `reservationDate`; Redis used to cache the public menu (TTL of 5 minutes) |
| **Consistency** | A Prisma `$transaction` for every multi-step operation (Orders ↔ Inventory) |
| **Scalability** | A stateless REST API; Socket.io configured to support the Redis adapter when scaling beyond one instance |
| **Documentation** | Swagger/OpenAPI for every endpoint + Socket event documentation in a `SOCKET_EVENTS.md` file |
| **Error Handling** | A centralized error middleware with a uniform shape: `{ success: false, message, errorCode, errors? }` |
| **Testing** | Jest + Supertest for the Backend (≥ 75% coverage for the Orders/Inventory modules), Vitest + RTL for the Frontends |

---

## 13. Proposed Development Roadmap

| Phase | Content | Estimated Duration |
|---|---|---|
| Phase 1 | Set up the Monorepo (TypeScript workspaces) + `tsconfig.base.json` + PostgreSQL + Prisma schema + migrations | 2–3 days |
| Phase 2 | Auth (JWT) + Branch model + branch-isolation middleware (all in TypeScript, strict mode) | 2 days |
| Phase 3 | Menu + Tables + QR code generation | 2–3 days |
| Phase 4 | Orders + business logic (Prisma transactions) + automatic inventory updates | 4 days |
| Phase 5 | Reservations + time-overlap logic | 2 days |
| Phase 6 | Socket.io integration (typed events, real-time kitchen ↔ waiter) | 2–3 days |
| Phase 7 | Reports module + cron alerts | 2 days |
| Phase 8a | **Frontend #1**: Admin Panel (React + TypeScript + Tailwind) — all eight pages | 6–8 days |
| Phase 8b | **Frontend #2**: Customer Menu App (React + TypeScript + Tailwind) — the public menu page + QR flow | 1–2 days |
| Phase 9 | `packages/shared-types` (syncing Zod schemas across the 3 apps) + testing (Backend + both Frontends) + Swagger docs | 3–4 days |
| Phase 10 | Dockerize (multi-stage TS build per app: api / admin-panel / customer-menu + PostgreSQL + Redis) + deployment | 2–3 days |

---

## 14. Acceptance Criteria

- [ ] All APIs return responses in a uniform shape (`success`, `data`, `message`).
- [ ] All branch data is fully isolated; no user (other than Super Admin) can access another branch's data.
- [ ] Order creation and inventory deduction happen within a single transaction (atomicity guaranteed).
- [ ] A table already reserved during the same time window cannot be reserved again (overlap check).
- [ ] Order status updates follow the state machine defined in section 8.4.
- [ ] Scanning any table's QR code shows the correct branch's menu without requiring login.
- [ ] The kitchen receives new orders in real time via Socket.io without needing a refresh.
- [ ] An automatic alert (DB + Socket.io) fires whenever an inventory item drops below the reorder threshold.
- [ ] The Super Admin can compare performance across all branches from a single screen (Reports).
- [ ] Every form in the Admin Panel enforces the same Zod rules used in the Backend (via `packages/shared-types`).
- [ ] Test coverage of at least 75% for the critical business logic (Orders/Inventory services).
- [ ] All code (Backend + Frontend #1 + Frontend #2) is written in TypeScript with `strict: true` in `tsconfig.json`, with zero `tsc --noEmit` errors before any merge.
- [ ] Frontend #2 (Customer Menu App) contains no write route and no form of authentication whatsoever — verified via code review before release.
- [ ] Frontend #2's build is fully separate from Frontend #1's (two independent `dist/` bundles per app), ensuring no admin code or routes leak into the customer-facing app.

---

## 15. Risks & Mitigations

| Risk | Impact | Proposed Solution |
|---|---|---|
| A race condition when deducting inventory from two concurrent orders | Inaccurate data | Prisma `$transaction` + PostgreSQL's default row locking |
| Cross-branch data leakage | Security/privacy breach | Enforce `branchId` on every query via a central middleware + dedicated unit tests for this scenario |
| Socket.io disconnects on a weak network in the kitchen | Delayed order receipt | Fallback: polling every 10 seconds via React Query as an additional safety layer |
| Data volume growth as branches multiply | Slow queries and reports | Composite indexing (`branchId + status`), pagination, materialized views for aggregated reports in the future |
| Guessing a `qrToken` to access other branches' menus | Unauthorized data exposure | Use a random UUID v4 + rate limiting on the public menu endpoint |

---

## 16. Detailed Use Cases

This section documents the system's key scenarios in a formal Use Case format (Actor, Preconditions, Main Flow, Alternate/Exception Flows, Postconditions) — used as a direct reference for writing acceptance tests later.

### UC-01: Create a New Order (Waiter)
| Field | Detail |
|---|---|
| **Actor** | Waiter/Staff |
| **Precondition** | The table is `AVAILABLE`; the waiter is logged in and belongs to the same branch |
| **Main Flow** | 1. The waiter opens `/tables` and selects an available table → 2. Adds items from the menu → 3. Submits the order (`POST /orders`) → 4. The Backend validates and deducts inventory within a transaction → 5. The table becomes `OCCUPIED` → 6. The kitchen receives `order:new` in real time |
| **Alternate Flow (A1)** | If any item is unavailable (`isAvailable: false`) → the entire order is rejected with a `400` error, before any inventory deduction |
| **Exception Flow (E1)** | If the required quantity of any ingredient exceeds `quantityInStock` → the entire order is rejected with a `409 Insufficient stock` error, and the transaction is fully rolled back — a partial order is never created |
| **Postcondition** | A new order in `PENDING` status, updated inventory, an `OCCUPIED` table, and a real-time notification delivered to the kitchen |

### UC-02: Update Order Status From the Kitchen (Kitchen Staff)
| Field | Detail |
|---|---|
| **Actor** | Kitchen Staff |
| **Precondition** | An order in `PENDING` or `PREPARING` status is visible on `/kitchen` |
| **Main Flow** | 1. Kitchen staff taps "Start Preparing" (`PENDING → PREPARING`) → 2. Taps "Ready" upon completion (`PREPARING → READY`) → 3. Each transition emits `order:statusUpdated` to the waiters' room |
| **Exception Flow (E1)** | Attempting to transition directly from `PENDING` to `SERVED` (skipping stages) → rejected with a `422` error via `isValidTransition()` in the Service Layer |
| **Postcondition** | The order status is updated; the waiter sees the update instantly without a refresh |

### UC-03: View the Menu via QR (Customer — no login)
| Field | Detail |
|---|---|
| **Actor** | Customer (anonymous) |
| **Precondition** | A printed QR code is affixed to an actual table; the `qrToken` is valid and not deleted |
| **Main Flow** | 1. The customer scans the QR code → 2. Frontend #2 opens at `/menu/:qrToken` → 3. It calls `GET /menu/public/:qrToken` → 4. The branch's menu is displayed, grouped by `category` |
| **Exception Flow (E1)** | The `qrToken` doesn't exist (a deleted table) → redirected to `NotFound.tsx` with a clear message |
| **Postcondition** | No modification to the database whatsoever — the operation is entirely read-only |

### UC-04: Reserve a Table (Waiter or Manager on behalf of a phone customer)
| Field | Detail |
|---|---|
| **Actor** | Waiter/Staff, Branch Manager |
| **Precondition** | The table exists within the same branch |
| **Main Flow** | 1. Enter the customer's details and the requested date/time → 2. `POST /reservations` → 3. The Backend runs `checkReservationConflict()` (section 8.2) → 4. If there's no conflict, the reservation is created with `CONFIRMED` status |
| **Exception Flow (E1)** | Another reservation on the same table overlaps in time within the 120-minute window → rejected with a `409 Conflict` error |
| **Postcondition** | A new reservation is recorded; no conflict is possible on that table later within the same time window |

### UC-05: Low-Stock Alert (Automated + Branch Manager)
| Field | Detail |
|---|---|
| **Actor** | The system (Cron Job) → Branch Manager (recipient) |
| **Precondition** | An item's `quantityInStock` drops below `reorderThreshold` after any deduction |
| **Main Flow** | 1. Following every inventory deduction inside `createOrder` (section 8.1) → 2. An immediate check: `if (quantityInStock < reorderThreshold)` → 3. `inventory:lowStock` is broadcast to the `branch:{id}:admin` room → 4. An additional periodic sweep every hour via `node-cron`, to catch cases that fall outside the order flow (e.g., a manual inventory adjustment) |
| **Postcondition** | The Branch Manager receives an instant toast + the record is later available via `GET /reports/stock-alerts` |

### UC-06: View the Daily Sales Report (Branch Manager)
| Field | Detail |
|---|---|
| **Actor** | Branch Manager, Super Admin |
| **Precondition** | At least one order in `PAID` status exists for the requested day |
| **Main Flow** | 1. Open `/reports` → 2. Select a date → 3. `GET /reports/daily-sales?branchId=&date=` → 4. A line chart (Recharts) of total sales and a bar chart of top-selling items are displayed |
| **Alternate Flow (A1)** | No paid orders exist for that day → a "no data" state is shown instead of a misleading empty chart |
| **Postcondition** | No data is modified — a read-only report built on an aggregation query |

### UC-07: Compare Branch Performance (Super Admin exclusively)
| Field | Detail |
|---|---|
| **Actor** | Super Admin only |
| **Precondition** | More than one active branch (`isActive: true`) exists in the system |
| **Main Flow** | 1. Open `/branches` → 2. `GET /reports/branches-comparison` → 3. A table/chart comparing sales and order counts per branch over the same date range is displayed |
| **Exception Flow (E1)** | A user with the `BRANCH_MANAGER` role attempts to hit this endpoint directly (bypassing the frontend) → rejected with `403 Forbidden` by the Backend, regardless of the route guard's state on the frontend |
| **Postcondition** | No data is modified — a purely analytical operation |

---

*End of document — Version v4.0. Now includes: full TypeScript adoption, a dual Frontend (Admin Panel + Customer Menu App), detailed per-role workflows (sections 11.6–11.9), and formal use cases (section 16) ready for building acceptance tests. Ready as a complete starting point for designing Prisma migrations and beginning actual development with Express.js + TypeScript + PostgreSQL + React.*
