# Product Requirements Document (PRD)
## نظام إدارة مطعم (Restaurant Management System) — Multi-Branch Edition

| البند | التفاصيل |
|---|---|
| اسم المشروع | Restaurant Management System |
| الإصدار | v4.0 |
| التاريخ | 2026-07-03 |
| اللغة (Language) | **TypeScript** (Backend + Frontend بالكامل) |
| Backend | Node.js + Express.js |
| ORM | Prisma |
| قاعدة البيانات | PostgreSQL |
| Validation | Zod |
| Frontend #1 | **Admin Panel** — React + TypeScript + Tailwind CSS (للموظفين: Manager, Waiter, Kitchen, Super Admin) |
| Frontend #2 | **Customer Menu App** — React + TypeScript + Tailwind CSS (تطبيق عام خفيف يُفتح عبر مسح QR، بدون تسجيل دخول) |
| Real-time | Socket.io |
| المصادقة | JWT (Access + Refresh Tokens) |
| الحالة | Draft v4 — إضافة سيناريوهات عمل تفصيلية لكل Role (11.6–11.9) وحالات استخدام رسمية (16) |

---

## 1. نظرة عامة (Overview)

نظام Backend + Admin Dashboard متكامل لإدارة عمليات مطعم (أو **سلسلة مطاعم متعددة الفروع**)، يشمل: الطلبات (Orders)، الطاولات (Tables)، المخزون (Inventory)، قائمة الطعام (Menu)، الحجوزات (Reservations)، تقارير تحليلية، لوحة تحكم إدارية، تحديثات لحظية بين المطبخ والويتر عبر WebSocket، وQR Code لكل طاولة لعرض القائمة مباشرة للعميل.

### 1.1 المشكلة (Problem Statement)
إدارة المطاعم يدويًا أو بأنظمة مجزّأة تؤدي إلى: أخطاء في المخزون، تعارض حجوزات، بطء التواصل بين المطبخ والصالة، وغياب رؤية موحدة على أداء الفروع المتعددة.

### 1.2 الهدف (Goal)
بناء نظام Backend دقيق ومتّسق (Strong Consistency عبر Prisma Transactions)، مزوَّد بلوحة تحكم React لعرض العمليات والتقارير لحظيًا، وقابل للتوسع أفقيًا ليدعم عدة فروع تحت حساب إدارة واحد (Multi-tenant per Branch).

### 1.3 التغييرات الجوهرية عن v1.0
| العنصر | v1.0 | v2.0 | v3.0 (الحالي) |
|---|---|---|---|
| Database | MongoDB + Mongoose | PostgreSQL + Prisma | PostgreSQL + Prisma |
| Validation | Joi / express-validator | Zod | Zod (مع أنواع TypeScript مُستنتَجة عبر `z.infer`) |
| Language | JavaScript (ضمني) | JavaScript (ضمني) | **TypeScript صراحةً — Backend + كلا الـ Frontends** |
| Frontend | لا يوجد | React + Tailwind CSS (Admin Dashboard فقط) | **واجهتان منفصلتان:** Admin Panel (خاص، للموظفين) + Customer Menu App (عام، عبر QR) |
| Real-time | غير مذكور | Socket.io | Socket.io (بدون تغيير) |
| Reports & Admin Panel | Optional | In Scope | In Scope |
| QR Code | Optional | In Scope | In Scope |
| Multi-Branch | غير مذكور | In Scope | In Scope |

> **توضيح مهم بخصوص الـ Frontend:** في نسخة v2.0 كان القسم 10.1 يذكر ضمنيًا "صفحة React عامة" لعرض القائمة عبر QR دون أن يُفرد لها بنية مستقلة — وهذا ما تمت معالجته في v3.0 عبر تعريف **تطبيقين Frontend منفصلين تمامًا** ضمن الـ Monorepo (راجع القسم 4.2 والقسم 11).

---

## 2. المستخدمون المستهدفون (User Roles)

| Role | الصلاحيات | نطاق العمل |
|---|---|---|
| **Super Admin** | إدارة كل الفروع، المستخدمين، الإعدادات العامة | كل الفروع (Global) |
| **Branch Manager** | إدارة فرع واحد: طلبات، طاولات، مخزون، تقارير الفرع | فرع محدد |
| **Waiter/Staff** | إنشاء/تحديث الطلبات، عرض حالة الطاولات | فرع محدد |
| **Kitchen Staff** | استقبال الطلبات لحظيًا (Socket.io)، تحديث حالة التحضير | فرع محدد |
| **Customer** | مسح QR Code، عرض القائمة، حجز طاولة (بدون تسجيل دخول) | فرع محدد |

> **ملاحظة معمارية:** كل مستخدم (باستثناء Super Admin) مرتبط بـ `branchId`، ويتم فرض هذا العزل (Data Isolation) على مستوى الـ Middleware في كل استعلام DB.

---

## 3. النطاق (Scope)

### 3.1 داخل النطاق (In Scope)
- ✅ Backend API كامل باستخدام Express.js + Prisma + PostgreSQL
- ✅ التحقق من صحة البيانات (Validation) بالكامل عبر Zod
- ✅ Database Schema: Branch, Menu, Orders, Tables, Reservations, Inventory, Users
- ✅ Business Logic: معالجة الطلبات، فحص توفر الطاولات، خصم المخزون التلقائي
- ✅ **Reports Module**: مبيعات يومية، تنبيهات نقص المخزون، أكثر الأصناف مبيعًا
- ✅ **Admin Panel** (Frontend #1): React + TypeScript + Tailwind — Dashboard خاص بالموظفين (Manager, Waiter, Kitchen, Super Admin)، يتطلب تسجيل دخول
- ✅ **Customer Menu App** (Frontend #2): React + TypeScript + Tailwind — تطبيق عام Read-Only، بدون تسجيل دخول، يُفتح عبر مسح QR الخاص بالطاولة
- ✅ **Socket.io**: تحديث حالة الطلبات لحظيًا بين المطبخ والويتر (داخل Admin Panel فقط)
- ✅ **QR Code لكل طاولة**: يوجّه العميل إلى Customer Menu App الخاص بالفرع/الطاولة
- ✅ **Multi-Branch Support**: عزل بيانات كامل لكل فرع + تقارير مجمّعة على مستوى Super Admin

### 3.2 خارج النطاق حاليًا (Out of Scope — لمراحل مستقبلية)
- ⛔ بوابة دفع إلكتروني (Stripe/Paymob Integration)
- ⛔ تطبيق موبايل مخصص للعميل (سيُستبدل بـ Web View عبر QR حاليًا)
- ⛔ نظام ولاء ونقاط (Loyalty Program)

---

## 4. البنية التقنية (Technical Architecture)

### 4.1 Tech Stack النهائي

| الطبقة | التقنية | السبب |
|---|---|---|
| Language | **TypeScript 5.x** (Strict Mode مفعّل) عبر Backend وكلا الـ Frontends | Type-Safety من الـ Database (Prisma) وحتى الـ UI (React Props)، اكتشاف الأخطاء وقت الـ Compile لا الـ Runtime |
| Runtime | Node.js (v20+ LTS) | استقرار وأداء |
| Framework | Express.js v4.x (مع `@types/express`) | خفيف ومرن، Middleware Ecosystem واسع |
| ORM | **Prisma** | يولّد أنواع TypeScript تلقائيًا من `schema.prisma` (`PrismaClient` مطابق 1:1 للـ Schema) |
| Database | **PostgreSQL 16** | ACID كامل، مناسب للعلاقات المعقدة (Multi-Branch, Orders↔Inventory) |
| Validation | **Zod** | Schema-first؛ الأنواع تُستنتَج تلقائيًا عبر `z.infer<typeof schema>` فتُستخدم كنوع الـ Request مباشرة بدون تكرار تعريف Interfaces يدويًا |
| Auth | JWT (Access 15min + Refresh 7d) + bcrypt | أمان + Stateless Sessions |
| Real-time | **Socket.io** (مع Typed Events عبر `Server<ClientToServerEvents, ServerToClientEvents>`) | دعم Rooms لكل فرع/مطبخ، Fallback لـ Polling |
| Frontend #1 — Admin Panel | **React 18 + TypeScript + Tailwind CSS** | لوحة تحكم الموظفين، Component-based، Type-Safe Props |
| Frontend #2 — Customer Menu App | **React 18 + TypeScript + Tailwind CSS** (Vite، بناء منفصل وأخف حجمًا) | تطبيق عام سريع التحميل عبر الموبايل بعد مسح QR |
| State Management (Frontend) | React Query (TanStack Query) v5 — Typed Hooks | Caching وSync تلقائي مع الـ API، أنواع الاستجابة مُستنتَجة من Zod Schemas المشتركة |
| Charts (Reports UI) | Recharts (مع `@types/recharts` عند الحاجة) | رسوم بيانية للتقارير |
| QR Generation | مكتبة `qrcode` (Node.js) + `@types/qrcode` | توليد QR ديناميكي لكل طاولة |
| API Documentation | Swagger (OpenAPI 3.0) عبر `swagger-jsdoc` أو توليد تلقائي من Zod (`zod-to-openapi`) | توثيق تفاعلي متزامن مع الأنواع الفعلية |
| Testing | Jest + Supertest + `ts-jest` (Backend) / Vitest + React Testing Library (كلا الـ Frontends) | تغطية كاملة للـ Business Logic مع فحص الأنواع أثناء الاختبار |
| Deployment | Docker (Multi-stage Build: `tsc` build ثم تشغيل الـ JS المُصرَّف) + Docker Compose (API + PostgreSQL + Redis) + PM2 | بيئة موحدة Dev/Prod، حجم Image أصغر بفصل مرحلة البناء عن مرحلة التشغيل |
| Caching (اختياري للأداء) | Redis | تسريع استعلامات القائمة عالية التكرار |

> **ملاحظة حول TypeScript في بيئة التطوير:** يُستخدم `tsx` أو `ts-node-dev` للتشغيل المباشر أثناء التطوير (Hot Reload بدون تصريف يدوي)، بينما الإنتاج (Production) يعتمد على `tsc` لتصريف الكود إلى JavaScript قبل التشغيل عبر `node dist/server.js` — هذا يفصل بين سرعة التطوير وأداء الإنتاج.

### 4.2 هيكل المشروع (Monorepo Structure)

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
│   │   │   │       # كل موديول: controller.ts, service.ts, route.ts, schema.zod.ts
│   │   │   ├── middlewares/          # auth.ts, branchScope.ts, errorHandler.ts, validate.ts
│   │   │   ├── sockets/               # index.ts, events.types.ts
│   │   │   ├── types/                 # express.d.ts (تمديد Request بـ user/branchId)
│   │   │   ├── utils/                  # qrGenerator.ts, responseFormatter.ts
│   │   │   └── app.ts
│   │   ├── prisma/
│   │   │   ├── schema.prisma          # Prisma يولّد الأنواع تلقائيًا إلى node_modules/.prisma/client
│   │   │   └── migrations/
│   │   ├── tsconfig.json
│   │   └── server.ts
│   │
│   ├── admin-panel/                    # Frontend #1 — React + TypeScript + Tailwind (خاص، Auth مطلوب)
│   │   ├── src/
│   │   │   ├── pages/                   # Dashboard.tsx, OrdersBoard.tsx, Tables.tsx, Inventory.tsx, Reports.tsx
│   │   │   ├── components/              # *.tsx
│   │   │   ├── hooks/                   # useOrdersSocket.ts, useAuth.ts (React Query, Typed)
│   │   │   ├── services/                # apiClient.ts (axios + Typed Responses من Zod Schemas المشتركة)
│   │   │   ├── types/                   # إعادة استخدام أنواع الـ Backend (عبر Shared Package أو نسخ الـ Types)
│   │   │   └── App.tsx
│   │   ├── tailwind.config.ts
│   │   └── tsconfig.json
│   │
│   └── customer-menu/                   # Frontend #2 — React + TypeScript + Tailwind (عام، بدون Auth)
│       ├── src/
│       │   ├── pages/
│       │   │   ├── MenuView.tsx          # الصفحة الوحيدة الأساسية: تُفتح عبر /menu/:qrToken
│       │   │   └── NotFound.tsx          # عند qrToken غير صالح
│       │   ├── components/                # MenuItemCard.tsx, CategoryTabs.tsx
│       │   ├── services/                  # publicMenuClient.ts (يستدعي GET /menu/public/:qrToken فقط)
│       │   └── App.tsx
│       ├── tailwind.config.ts
│       └── tsconfig.json
│
├── packages/
│   └── shared-types/                    # (اختياري لكن موصى به) أنواع وZod Schemas مشتركة بين الـ 3 تطبيقات
│       └── src/
│           ├── schemas/                  # نفس Zod Schemas المستخدمة في الـ Backend
│           └── index.ts
│
├── docker-compose.yml
├── tsconfig.base.json                    # إعدادات TS مشتركة (strict, target, moduleResolution)
└── package.json                          # npm/pnpm Workspaces لإدارة الـ Monorepo
```

> **لماذا `packages/shared-types`؟** بدلاً من تكرار تعريف Zod Schemas في الـ Backend والـ Admin Panel، تُعرَّف مرة واحدة في Package مشترك ويستوردها الطرفان. هذا يضمن أن التحقق من صحة البيانات (Client-side Validation في النموذج) مطابق تمامًا لما يتحقق منه الـ Server، ويمنع أي Drift بين الطرفين — وهو نمط شائع في Monorepos المبنية بـ TypeScript (npm/pnpm Workspaces + `tsconfig` Project References).

### 4.3 معمارية الطبقات (Layered Architecture — Backend)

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
                                                    (بالتوازي) Socket.io Emit → Kitchen/Waiter Rooms
```

---

## 5. مخطط قاعدة البيانات (Prisma Schema)

> يُلاحظ إضافة `branchId` في كل الموديلات المرتبطة بالعمليات، لضمان **Multi-Branch Data Isolation**.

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
  branchId     String?           // NULL فقط لدور SUPER_ADMIN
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
  qrCodeUrl      String?      // رابط صورة الـ QR المولّدة
  qrToken        String       @unique @default(uuid()) // مستخدم داخل رابط الـ QR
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

> **ملاحظة تقنية:** استخدام `Decimal` بدلاً من `Float` لتفادي أخطاء التقريب في الحسابات المالية (Price, Quantity) — هذا معيار أساسي في أي نظام مالي.

---

## 6. طبقة التحقق (Zod Validation Schemas)

كل Endpoint يمرّ عبر `Middleware: validate(schema)` يستخدم Zod للتحقق قبل الوصول للـ Controller.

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
    ).min(1, "الطلب يجب أن يحتوي على صنف واحد على الأقل"),
  }),
});

export const updateOrderStatusSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    status: z.enum(["PENDING", "PREPARING", "READY", "SERVED", "PAID", "CANCELLED"]),
  }),
});

// استنتاج الأنواع تلقائيًا من الـ Schema بدل تعريف Interface يدوي مكرر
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
    phoneNumber: z.string().regex(/^01[0-2,5]{1}[0-9]{8}$/, "رقم هاتف غير صحيح"),
    numberOfGuests: z.number().int().min(1).max(20),
    reservationDate: z.coerce.date().refine((d: Date) => d > new Date(), "التاريخ يجب أن يكون مستقبليًا"),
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

> **فائدة `z.infer` هندسيًا:** بدل كتابة `interface CreateOrderInput { tableId: string; items: {...}[] }` يدويًا (والذي قد ينحرف عن الـ Schema الفعلية بمرور الوقت)، يُستخرَج النوع مباشرة من تعريف Zod نفسه — أي تعديل على قواعد التحقق يُحدّث النوع تلقائيًا في كل مكان يستخدمه (Controller, Service)، وهذا مصدر واحد للحقيقة (Single Source of Truth).

---

## 7. متطلبات الـ APIs (API Requirements)

> **Base URL:** `/api/v1`
> **Auth Header:** `Authorization: Bearer <JWT>`
> **Branch Scoping:** يُستخرج `branchId` تلقائيًا من التوكن لكل الأدوار عدا `SUPER_ADMIN` (يمرَّر عبر Query Param `?branchId=`)

### 7.1 Authentication
| Method | Endpoint | الوصف |
|---|---|---|
| POST | `/auth/register` | تسجيل مستخدم (Admin only) |
| POST | `/auth/login` | تسجيل الدخول |
| POST | `/auth/refresh` | تجديد التوكن |

### 7.2 Branches (Multi-Branch)
| Method | Endpoint | الوصف | الصلاحية |
|---|---|---|---|
| POST | `/branches` | إنشاء فرع جديد | Super Admin |
| GET | `/branches` | عرض كل الفروع | Super Admin |
| GET | `/branches/:id/summary` | ملخص أداء فرع (طلبات، مبيعات) | Super Admin / Branch Manager |
| PUT | `/branches/:id` | تعديل بيانات فرع | Super Admin |

### 7.3 Menu APIs
| Method | Endpoint | الوصف |
|---|---|---|
| GET | `/menu?branchId=` | عرض قائمة فرع محدد |
| GET | `/menu/public/:qrToken` | **عرض القائمة للعميل عبر QR (بدون تسجيل دخول)** |
| POST | `/menu` | إضافة صنف |
| PUT | `/menu/:id` | تعديل صنف |
| DELETE | `/menu/:id` | حذف صنف |

### 7.4 Tables & QR Code
| Method | Endpoint | الوصف |
|---|---|---|
| GET | `/tables?branchId=` | عرض الطاولات وحالتها |
| POST | `/tables` | إضافة طاولة (يولّد `qrToken` + `qrCodeUrl` تلقائيًا) |
| GET | `/tables/:id/qrcode` | تحميل صورة QR للطباعة (PNG/SVG) |
| PUT | `/tables/:id/status` | تحديث حالة الطاولة |

### 7.5 Reservation APIs
| Method | Endpoint | الوصف |
|---|---|---|
| POST | `/reservations` | إنشاء حجز (فحص تعارض زمني) |
| GET | `/reservations?branchId=` | عرض الحجوزات |
| PUT | `/reservations/:id/cancel` | إلغاء حجز |

### 7.6 Order APIs
| Method | Endpoint | الوصف |
|---|---|---|
| POST | `/orders` | إنشاء طلب (يُطلق حدث `order:new` عبر Socket.io لغرفة المطبخ) |
| GET | `/orders?branchId=&status=` | عرض الطلبات |
| GET | `/orders/:id` | تفاصيل طلب |
| PUT | `/orders/:id/status` | تحديث الحالة (يُطلق `order:statusUpdated`) |
| DELETE | `/orders/:id` | إلغاء طلب |

### 7.7 Inventory APIs
| Method | Endpoint | الوصف |
|---|---|---|
| GET | `/inventory?branchId=` | عرض المخزون |
| POST | `/inventory` | إضافة عنصر |
| PUT | `/inventory/:id` | تحديث/إعادة تخزين |
| GET | `/inventory/alerts?branchId=` | العناصر تحت حد إعادة الطلب |

### 7.8 Reports APIs
| Method | Endpoint | الوصف |
|---|---|---|
| GET | `/reports/daily-sales?branchId=&date=` | إجمالي المبيعات اليومية |
| GET | `/reports/top-items?branchId=&range=` | الأصناف الأكثر مبيعًا |
| GET | `/reports/stock-alerts?branchId=` | تنبيهات نقص المخزون |
| GET | `/reports/branches-comparison` | مقارنة أداء الفروع (Super Admin فقط) |

---

## 8. منطق العمل التفصيلي (Business Logic)

### 8.1 معالجة الطلبات (Order Processing Flow) — عبر Prisma Transaction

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
    // 1. التحقق من الطاولة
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

      // 2. فحص المخزون لكل مكوّن
      for (const ing of menuItem.ingredients) {
        const required = ing.quantityUsed.toNumber() * item.quantity;
        if (ing.inventoryItem.quantityInStock.lt(required)) {
          throw new AppError(409, `Insufficient stock: ${ing.inventoryItem.itemName}`);
        }
      }

      // 3. خصم المخزون (Atomic داخل نفس الـ Transaction)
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

    // 4. إنشاء الطلب وتحديث حالة الطاولة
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

> **ملاحظة دقيقة:** حقول `Decimal` في Prisma (مثل `quantityUsed`, `quantityInStock`) تُمثَّل بنوع `Prisma.Decimal`، وليس `number` عاديًا — لذلك التعامل معها يتم عبر دوالها الخاصة (`.toNumber()`, `.lt()`, `.gte()`) بدلًا من عمليات الحساب المباشرة (`<`, `+`)، تفاديًا لفقدان الدقة (Precision Loss) في العمليات المالية. هذا فرق جوهري ينكشف فقط بفضل TypeScript، إذ يمنع الـ Compiler أي مقارنة أو عملية حسابية خاطئة على النوع `Decimal` قبل التشغيل أصلًا.

> **لماذا Prisma `$transaction`؟** يضمن أن خصم المخزون وإنشاء الطلب يحدثان معًا أو لا يحدثان إطلاقًا (Atomicity) — لو فشلت أي خطوة (مثال: نفاد مخزون في منتصف العملية) يتم الـ Rollback الكامل تلقائيًا، وهو الحل العلمي الصحيح لمشكلة Race Condition عند إنشاء طلبين متزامنين لنفس الصنف.

### 8.2 فحص توفر الطاولات وتعارض الحجوزات (Time Overlap Check)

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

### 8.3 تحديث المخزون التلقائي + تنبيهات النقص
- الخصم يتم **ضمن نفس الـ Transaction** الخاصة بإنشاء الطلب (انظر 8.1).
- عقب كل خصم، Service منفصل (`inventory.service.js`) يتحقق: `if (quantityInStock < reorderThreshold)` → يُدرج سجل في جدول تنبيهات (أو يُرسل Event عبر Socket.io لغرفة `branch:{id}:admin`).
- **Cron Job** (`node-cron`, يعمل كل ساعة) يفحص كل عناصر المخزون في كل الفروع ويجمّع تقرير `stock-alerts` محدث.

### 8.4 آلة حالة الطلب (Order Status State Machine)
```
PENDING → PREPARING → READY → SERVED → PAID
    ↓
CANCELLED (مسموح فقط قبل PREPARING)
```
يُفرض هذا الانتقال عبر دالة `isValidTransition(currentStatus, newStatus)` في الـ Service Layer، وأي محاولة انتقال غير صحيح تُرجع `422 Unprocessable Entity`.

---

## 9. Socket.io — التحديث اللحظي (Real-time Layer)

### 9.1 التصميم (Rooms Strategy)
لكل فرع Namespace/Room مستقل لضمان عزل البيانات بين الفروع:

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
    const { branchId, role } = socket.handshake.auth as SocketAuthPayload; // مُتحقَّق منه مسبقًا عبر JWT Middleware

    socket.join(`branch:${branchId}`);
    if (role === "KITCHEN") socket.join(`branch:${branchId}:kitchen`);
    if (role === "WAITER") socket.join(`branch:${branchId}:waiters`);
  });
}
```

> **فائدة الـ Typed Events:** تعريف `ServerToClientEvents` يجعل `io.to(room).emit("order:new", payload)` مفحوصًا بالكامل من الـ Compiler — أي خطأ في اسم الحدث أو شكل الـ Payload (مثال: نسيان حقل `tableNumber`) يظهر فورًا في وقت الكتابة، وليس بعد أن يفشل التحديث اللحظي في الإنتاج.

### 9.2 عقد الأحداث (Event Contract)

| الحدث (Event) | المُرسِل | المستقبِل (Room) | الـ Payload |
|---|---|---|---|
| `order:new` | Server (بعد إنشاء الطلب) | `branch:{id}:kitchen` | `{ orderId, tableNumber, items }` |
| `order:statusUpdated` | Server | `branch:{id}:waiters`, `branch:{id}:kitchen` | `{ orderId, newStatus }` |
| `inventory:lowStock` | Server | `branch:{id}:admin` | `{ itemName, quantityInStock, threshold }` |
| `table:statusChanged` | Server | `branch:{id}` | `{ tableId, status }` |

### 9.3 مثال تدفق كامل (End-to-End Flow)
1. الويتر يرسل `POST /orders` → Prisma Transaction تنجح.
2. الـ Controller يستدعي `io.to('branch:{id}:kitchen').emit('order:new', payload)`.
3. شاشة المطبخ (React) تستقبل الحدث فورًا عبر `useSocket` Hook وتعرض الطلب دون Refresh.
4. المطبخ يحدّث الحالة إلى `READY` → Endpoint `PUT /orders/:id/status` → يُطلق `order:statusUpdated` لغرفة الويترز.

---

## 10. QR Code لكل طاولة

### 10.1 آلية التوليد
- عند إنشاء `Table` جديدة، يُولَّد `qrToken` (UUID فريد) تلقائيًا عبر Prisma `@default(uuid())`.
- Endpoint `GET /tables/:id/qrcode` يستخدم مكتبة `qrcode`:

```ts
// utils/qrGenerator.ts
import QRCode from "qrcode";

async function generateTableQR(qrToken: string): Promise<Buffer> {
  const publicMenuUrl = `${process.env.CUSTOMER_MENU_APP_URL}/menu/${qrToken}`;
  return await QRCode.toBuffer(publicMenuUrl, { type: "png", width: 400 });
}
```

- الـ QR يوجّه تحديدًا إلى **Frontend #2 (Customer Menu App)** — تطبيق React + TypeScript مستقل تمامًا عن الـ Admin Panel (راجع القسم 4.2 و11.2)، صفحته الوحيدة `MenuView.tsx` تستدعي `GET /menu/public/:qrToken` بدون أي مصادقة، والتي تُرجع قائمة الفرع المرتبط بالطاولة فقط (يُستخرج `branchId` من `qrToken` عبر Join مع جدول `Table`).

### 10.2 اعتبارات أمنية
- `qrToken` عشوائي (UUID v4) غير قابل للتخمين — لا يُستخدم `tableId` التسلسلي مباشرة لتفادي التعداد (Enumeration Attack).
- الـ Endpoint العام للقائمة **Read-Only** فقط؛ لا يسمح بأي عملية كتابة (مثال: الطلب المباشر من العميل خارج النطاق الحالي — راجع قسم 3.2).

---

## 11. التطبيقات الأمامية (Frontend Applications)

المشروع يحتوي على **تطبيقَي Frontend منفصلين تمامًا** (كل منهما React 18 + TypeScript + Tailwind CSS، لكن بنطاق ومصادقة مختلفين جذريًا) — لا يوجد Frontend واحد فقط يخدم كل الأغراض:

| | **Frontend #1: Admin Panel** | **Frontend #2: Customer Menu App** |
|---|---|---|
| الجمهور | موظفو المطعم (Waiter, Kitchen, Manager, Super Admin) | عميل المطعم (Anonymous) |
| المصادقة | مطلوبة (JWT) | **بدون مصادقة إطلاقًا** |
| نقطة الدخول | تسجيل دخول عبر رابط ثابت (`admin.restaurant.com`) | مسح QR على الطاولة (`menu.restaurant.com/menu/:qrToken`) |
| عدد الصفحات | 8 صفحات (Dashboard, Orders, Tables...) | صفحة أساسية واحدة (`MenuView`) + صفحة خطأ |
| الاتصال اللحظي | Socket.io (Orders Board لحظي) | **لا يوجد** — Read-Only بحت، لا يحتاج WebSocket |
| حجم الـ Bundle | أكبر (تطبيق كامل بصلاحيات متعددة) | أصغر عمدًا (Build منفصل، تحميل سريع على موبايل العميل) |
| الكتابة (Write Operations) | كاملة (CRUD على كل الموارد) | **ممنوعة بالكامل** — استدعاء واحد فقط: `GET /menu/public/:qrToken` |

> **لماذا تطبيقان منفصلان لا تطبيق واحد بصفحة عامة؟** فصل الـ Build يمنع تسريب أي كود أو Route خاص بالإدارة (حتى لو كان محميًا بـ Auth) إلى الحزمة (Bundle) التي يحمّلها هاتف العميل، ويقلل زمن التحميل الأول (First Load) للقائمة العامة، وهو معيار مهم لتجربة مستخدم سريعة عبر شبكات الموبايل داخل المطعم.

### 11.1 Frontend #1 — Admin Panel: الصفحات الأساسية
| الصفحة | الوصف | متاحة لـ |
|---|---|---|
| **Dashboard** | إحصائيات لحظية (طلبات نشطة، مبيعات اليوم، تنبيهات مخزون) | كل الأدوار (محتوى مختلف حسب الدور) |
| **Orders Board** | عرض Kanban للطلبات (Pending/Preparing/Ready/Served) بتحديث لحظي عبر Socket.io | Waiter, Kitchen, Manager |
| **Tables** | خريطة الطاولات + حالتها + توليد/طباعة QR | Manager, Waiter |
| **Menu Management** | CRUD كامل لأصناف القائمة والمكوّنات | Manager, Super Admin |
| **Inventory** | عرض المخزون + تنبيهات النقص (لون أحمر للعناصر تحت الحد) | Manager |
| **Reports** | Recharts: مبيعات يومية (Line Chart)، أكثر الأصناف مبيعًا (Bar Chart) | Manager, Super Admin |
| **Branches Overview** | مقارنة أداء كل الفروع في شاشة واحدة | **Super Admin فقط** |
| **Users & Roles** | إدارة الموظفين وصلاحياتهم | Super Admin, Manager (محدود) |

### 11.2 Frontend #2 — Customer Menu App: التفاصيل
- صفحة وحيدة عمليًا: `MenuView.tsx` على المسار `/menu/:qrToken`.
- عند التحميل: تستدعي `GET /menu/public/:qrToken` مرة واحدة، تعرض الأصناف مصنّفة حسب `category` (Tabs)، بدون أي حالة معقدة (لا حاجة لـ React Query هنا فعليًا — `useEffect` + `useState` بسيطان كافيان لأن البيانات Read-Only وغير متكررة الجلب).
- `qrToken` غير صالح أو منتهي (طاولة محذوفة مثلًا) → إعادة توجيه إلى `NotFound.tsx` برسالة واضحة للعميل.
- لا يحتوي على أي Route محمي، لا Login، لا Local State يخص مستخدمًا معينًا.

### 11.3 معمارية الـ Frontend #1 (Admin Panel)
```
React 18 (Vite) + TypeScript + Tailwind CSS
   │
   ├── TanStack React Query (Typed) → يدير كل Server State (fetch/cache/invalidate)
   ├── Socket.io-client (Typed Events) → useOrdersSocket() Hook مخصص لكل صفحة تحتاج Real-time
   ├── React Router v6 → فصل المسارات حسب الدور (Protected Routes + Role Guards)
   └── Zod Schemas مستوردة من packages/shared-types → Client-side Form Validation مطابقة تمامًا لقواعد الـ Backend
```

### 11.4 مثال Hook للتحديث اللحظي (TypeScript)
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

### 11.5 مثال صفحة Frontend #2 (Customer Menu App) — مبسّطة عمدًا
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
      .catch(() => setError("هذه الطاولة غير موجودة أو الرابط غير صالح"));
  }, [qrToken]);

  if (error) return <p className="text-center text-red-600 mt-10">{error}</p>;
  if (!menu) return <p className="text-center mt-10">جاري تحميل القائمة...</p>;

  return (
    <div className="max-w-md mx-auto p-4">
      <h1 className="text-xl font-bold mb-4">{menu.branchName}</h1>
      {/* عرض الأصناف مصنّفة — لا حاجة لأي Auth أو Write Operation هنا */}
    </div>
  );
}
```

### 11.6 آلية حماية المسارات حسب الدور (Role-Based Route Guards)

كل الأدوار الثلاثة (Branch Manager, Waiter, Kitchen) تدخل من نفس تطبيق Frontend #1، لكن `React Router v6` يعرض مسارات مختلفة حسب `role` المستخرج من الـ JWT بعد تسجيل الدخول:

```tsx
// admin-panel/src/routes/ProtectedRoute.tsx
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

type Role = "SUPER_ADMIN" | "BRANCH_MANAGER" | "WAITER" | "KITCHEN";

interface ProtectedRouteProps {
  allowedRoles: Role[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps): JSX.Element {
  const { user } = useAuth(); // { role: Role, branchId: string } من الـ JWT المفكوك

  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) return <Navigate to="/unauthorized" replace />;

  return <Outlet />; // يسمح بعرض المسارات الفرعية
}
```

```tsx
// admin-panel/src/App.tsx (تعريف المسارات)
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

> **ملاحظة أمنية دقيقة:** هذا الـ Guard في الفرونت هو UX فقط (يمنع الظهور، لا يمنع الوصول الفعلي للبيانات). الحماية الحقيقية تظل على الـ Backend عبر `authMiddleware` + `branchScope` (القسم 4.3) — أي طلب API من مستخدم بدور غير مصرَّح له يُرفض بـ `403 Forbidden` بغض النظر عما يعرضه الفرونت. **لا يُعتمَد أبدًا على فحص الصلاحيات في الـ Client كطبقة حماية وحيدة.**

### 11.7 جدول مقارنة تفصيلي لكل Role

| | **Branch Manager** | **Waiter/Staff** | **Kitchen Staff** |
|---|---|---|---|
| **شاشة الدخول الافتراضية** | `/dashboard` (نظرة عامة على الفرع) | `/tables` (خريطة الطاولات) | `/kitchen` (شاشة عرض الطلبات الواردة فقط) |
| **المسارات المتاحة** | كل شيء عدا `/branches` (خاص بـ Super Admin) | `/tables`, `/orders` | `/kitchen` فقط (شاشة مبسّطة بلا Sidebar كامل) |
| **صلاحيات الكتابة** | CRUD كامل: Menu, Inventory, Users (محدود)، تعديل/إلغاء أي طلب | إنشاء طلب، إضافة أصناف لطلب مفتوح، تحديث حالة الطاولة | تحديث حالة الطلب فقط (`PREPARING` → `READY`) |
| **Socket.io Rooms المنضم إليها** | `branch:{id}` (كل الأحداث) + `branch:{id}:admin` (تنبيهات المخزون) | `branch:{id}:waiters` | `branch:{id}:kitchen` |
| **الأحداث التي يستقبلها** | الكل: `order:new`, `order:statusUpdated`, `inventory:lowStock`, `table:statusChanged` | `order:statusUpdated`, `table:statusChanged` | `order:new` فقط |
| **مكوّن الواجهة الرئيسي** | `Dashboard.tsx` + Recharts + Kanban كامل قابل للتعديل | `TableMap.tsx` (Grid تفاعلي) + `OrderForm.tsx` | `KitchenTicketList.tsx` (بطاقات كبيرة، بلا تفاصيل مالية) |

### 11.8 تدفق العمل التفصيلي (End-to-End Workflow) لكل Role

**Waiter/Staff:**
1. يفتح `/tables` → يرى `TableMap.tsx` مبني من `useQuery(["tables", branchId], fetchTables)` (React Query، Cache قصير المدة لأن الحالة تتغير بسرعة).
2. يضغط على طاولة `AVAILABLE` → يفتح `OrderForm.tsx` (Modal) يعرض القائمة (`useQuery(["menu", branchId])`) مفلترة على `isAvailable: true`.
3. يبني الطلب (Cart محلي عبر `useState<CartItem[]>` بسيط داخل الـ Component — لا حاجة لـ Global State لأن الـ Cart مؤقت لكل طلب فردي).
4. الضغط على "إرسال" → `useMutation` (React Query) يستدعي `POST /orders`.
5. عند النجاح: `queryClient.invalidateQueries(["tables"])` يحدّث لون الطاولة إلى `OCCUPIED` فورًا، وينتقل تلقائيًا لـ `/orders`.
6. لا حاجة لأي إجراء إضافي: الحدث `order:statusUpdated` (المُرسَل من الـ Backend عندما يغيّر المطبخ الحالة) يصل لغرفة `branch:{id}:waiters` عبر `useOrdersSocket` (القسم 11.4)، فتتحدث بطاقة الطلب في `OrdersBoard.tsx` تلقائيًا دون Refresh أو Polling.

**Kitchen Staff:**
1. يفتح `/kitchen` → شاشة مبسّطة عمدًا (Full-screen، خط كبير، بلا أسعار — المطبخ لا يحتاج بيانات مالية؛ مبدأ **Least Privilege في عرض البيانات** لا فقط في الصلاحيات).
2. عند إنشاء الويتر طلبًا جديدًا، السيرفر يبث `order:new` إلى `branch:{id}:kitchen` فقط (وليس لكل الفرع) — لهذا التقسيم بالـ Rooms أهمية مباشرة: المطبخ لا يُغرَق بأحداث لا تخصه مثل `inventory:lowStock`.
3. `KitchenTicketList.tsx` يستمع للحدث ويضيف Ticket جديد فورًا أعلى القائمة (Optimistic UI بدون انتظار Refetch).
4. عند اكتمال التحضير، الضغط على زر "جاهز" → `PUT /orders/:id/status { status: "READY" }` عبر `useMutation` بسيط (لا Form، زر واحد لكل حالة تالية مسموحة حسب State Machine القسم 8.4).
5. هذا يُطلق `order:statusUpdated` الذي يصل لكل من الويتر (`branch:{id}:waiters`) والمطبخ نفسه (تأكيد محلي للإرسال).

**Branch Manager:**
- الأوسع صلاحية بعد Super Admin: يرى كل ما يراه الويتر والمطبخ **بالإضافة إلى** `Dashboard`, `Menu Management`, `Inventory`, `Reports`.
- الفارق الجوهري: `Dashboard.tsx` يجمّع بيانات من عدة Endpoints بالتوازي عبر `useQueries` (الصيغة الجمعية في React Query للطلبات المتزامنة المتعددة) بدل استعلام واحد، لأن الشاشة تعرض: عدد الطلبات النشطة + إجمالي مبيعات اليوم + تنبيهات المخزون في وقت واحد.
- هو المستخدم الوحيد (على مستوى الفرع) الذي يستقبل `inventory:lowStock` عبر غرفة `branch:{id}:admin` مباشرة على شاشته، فيظهر له Toast/Notification فوري دون الحاجة لفتح صفحة Inventory يدويًا.
- يملك صلاحية **تعديل/إلغاء** طلب حتى لو لم يُنشئه هو (الويتر لا يملك صلاحية إلغاء طلب بعد `PREPARING` مثلًا، لكن الـ Manager يملكها كـ Override — يُفرض هذا الفرق في الصلاحية على مستوى الـ Backend داخل `isValidTransition()`، وليس فقط بإخفاء الزر في الواجهة).

### 11.9 قرار تصميمي: لماذا Rooms منفصلة لا Broadcast عام؟

لو استُخدم `io.to(branch:{id}).emit(...)` لكل الأحداث بدل تقسيمها لـ Rooms فرعية (`:kitchen`, `:waiters`, `:admin`)، كانت كل شاشة (حتى شاشة المطبخ المبسّطة) ستستقبل كل الأحداث وتُضطر لفلترتها على الـ Client — وهذا يهدر Bandwidth على شبكة قد تكون ضعيفة داخل المطبخ، ويُعقّد منطق الفرونت بلا داعٍ. التصميم الحالي (Rooms مقسّمة من جهة السيرفر) يجعل كل تطبيق Client "أعمى" عن الأحداث التي لا تخصه أصلًا — الفلترة تحدث عند المصدر لا عند الوجهة، وهو مبدأ تصميمي عام في أنظمة الرسائل (**Filter at the Source, Not at the Sink**).

---

## 12. متطلبات غير وظيفية (Non-Functional Requirements)

| المتطلب | التفصيل |
|---|---|
| **الأمان** | bcrypt لكلمات المرور، Helmet.js، Rate Limiting، عزل بيانات الفروع (Row-Level Scoping عبر `branchId` في كل Query)، CORS مقيّد لدومين الـ Admin Panel |
| **الأداء** | فهرسة (`@@index`) على `branchId`, `status`, `reservationDate`؛ استخدام Redis لتخزين القائمة العامة (Public Menu) المؤقت (TTL 5 دقائق) |
| **الاتساق** | Prisma `$transaction` لكل عملية متعددة الخطوات (Orders ↔ Inventory) |
| **قابلية التوسع** | REST API عديم الحالة (Stateless)؛ Socket.io مهيّأ لدعم Redis Adapter عند التوسع لأكثر من Instance |
| **التوثيق** | Swagger/OpenAPI لكل Endpoint + توثيق Socket Events في ملف `SOCKET_EVENTS.md` |
| **معالجة الأخطاء** | Centralized Error Middleware بصيغة موحدة: `{ success: false, message, errorCode, errors? }` |
| **الاختبار** | Jest + Supertest للـ Backend (تغطية ≥ 75% لموديولات Orders/Inventory)، Vitest + RTL للـ Frontend |

---

## 13. خطة التنفيذ المقترحة (Development Roadmap)

| المرحلة | المحتوى | المدة التقديرية |
|---|---|---|
| Phase 1 | إعداد Monorepo (TypeScript Workspaces) + `tsconfig.base.json` + PostgreSQL + Prisma Schema + Migrations | 2-3 أيام |
| Phase 2 | Auth (JWT) + Branch Model + Middleware عزل الفروع (كل ذلك بـ TypeScript، Strict Mode) | 2 أيام |
| Phase 3 | Menu + Tables + QR Code Generation | 2-3 أيام |
| Phase 4 | Orders + Business Logic (Prisma Transactions) + Inventory Auto-Update | 4 أيام |
| Phase 5 | Reservations + Time Overlap Logic | 2 أيام |
| Phase 6 | Socket.io Integration (Typed Events, Kitchen ↔ Waiter Real-time) | 2-3 أيام |
| Phase 7 | Reports Module + Cron Alerts | 2 أيام |
| Phase 8a | **Frontend #1**: Admin Panel (React + TypeScript + Tailwind) — كل الصفحات الثماني | 6-8 أيام |
| Phase 8b | **Frontend #2**: Customer Menu App (React + TypeScript + Tailwind) — صفحة القائمة العامة + QR Flow | 1-2 يوم |
| Phase 9 | `packages/shared-types` (مزامنة Zod Schemas بين الـ 3 تطبيقات) + Testing (Backend + كلا الـ Frontends) + Swagger Docs | 3-4 أيام |
| Phase 10 | Dockerize (Multi-stage TS Build لكل تطبيق: api / admin-panel / customer-menu + PostgreSQL + Redis) + Deployment | 2-3 أيام |

---

## 14. معايير القبول (Acceptance Criteria)

- [ ] جميع الـ APIs تُرجع استجابات موحدة الصيغة (`success`, `data`, `message`).
- [ ] كل بيانات الفروع معزولة تمامًا؛ لا يمكن لأي مستخدم (عدا Super Admin) الوصول لبيانات فرع آخر.
- [ ] عملية إنشاء الطلب وخصم المخزون تتم داخل Transaction واحدة (Atomicity مضمونة).
- [ ] لا يمكن حجز طاولة محجوزة مسبقًا في نفس الفترة الزمنية (فحص Overlap).
- [ ] تحديث حالة الطلب يتبع الـ State Machine المحددة في القسم 8.4.
- [ ] مسح QR Code الخاص بأي طاولة يعرض قائمة الفرع الصحيح دون الحاجة لتسجيل دخول.
- [ ] المطبخ يستقبل الطلبات الجديدة لحظيًا عبر Socket.io دون الحاجة لـ Refresh.
- [ ] تنبيه تلقائي (DB + Socket.io) عند وصول أي عنصر مخزون لحد إعادة الطلب.
- [ ] Super Admin يستطيع مقارنة أداء كل الفروع من شاشة واحدة (Reports).
- [ ] كل النماذج (Forms) في الـ Admin Panel تُطبّق نفس قواعد الـ Zod المستخدمة في الـ Backend (عبر `packages/shared-types`).
- [ ] تغطية اختبارات لا تقل عن 75% للـ Business Logic الحرجة (Orders/Inventory Services).
- [ ] الكود بالكامل (Backend + Frontend #1 + Frontend #2) مكتوب بـ TypeScript مع `strict: true` في `tsconfig.json`، ولا يحتوي على أخطاء `tsc --noEmit` قبل أي Merge.
- [ ] Frontend #2 (Customer Menu App) لا يحتوي على أي Route كتابة (Write) أو أي شكل من أشكال المصادقة — يُتحقق من ذلك عبر مراجعة الكود (Code Review) قبل النشر.
- [ ] Build الخاص بـ Frontend #2 منفصل تمامًا عن Frontend #1 (حزمتان مستقلتان `dist/` لكل تطبيق)، بما يضمن عدم تسريب كود/مسارات الإدارة إلى تطبيق العميل.

---

## 15. المخاطر والتحديات (Risks & Mitigations)

| الخطر | التأثير | الحل المقترح |
|---|---|---|
| Race Condition عند خصم المخزون من طلبين متزامنين | بيانات غير دقيقة | Prisma `$transaction` + Row Locking الافتراضي في PostgreSQL |
| تسريب بيانات بين الفروع (Cross-Branch Data Leak) | خرق أمني/خصوصية | فرض `branchId` في كل Query عبر Middleware مركزي + Unit Tests مخصصة لهذا السيناريو |
| انقطاع اتصال Socket.io في شبكة ضعيفة بالمطبخ | تأخر استلام الطلبات | Fallback: Polling كل 10 ثوانٍ عبر React Query كطبقة أمان إضافية |
| نمو حجم البيانات مع تعدد الفروع | بطء الاستعلامات والتقارير | Indexing مركّب (`branchId + status`), Pagination, Materialized Views للتقارير المجمّعة مستقبلًا |
| تخمين `qrToken` للوصول لقوائم فروع أخرى | كشف بيانات غير مصرح بها | استخدام UUID v4 عشوائي + Rate Limiting على Endpoint القائمة العامة |

---

## 16. حالات الاستخدام التفصيلية (Detailed Use Cases)

يوثّق هذا القسم أهم سيناريوهات النظام بصيغة Use Case رسمية (Actor, Preconditions, Main Flow, Alternate/Exception Flows, Postconditions) — يُستخدَم كمرجع مباشر لكتابة اختبارات القبول (Acceptance Tests) لاحقًا.

### UC-01: إنشاء طلب جديد (Waiter)
| البند | التفصيل |
|---|---|
| **Actor** | Waiter/Staff |
| **Precondition** | الطاولة بحالة `AVAILABLE`، الويتر مسجّل دخول وينتمي لنفس الفرع |
| **Main Flow** | 1. الويتر يفتح `/tables` ويختار طاولة متاحة → 2. يضيف أصنافًا من القائمة → 3. يرسل الطلب (`POST /orders`) → 4. الـ Backend يتحقق من المخزون داخل Transaction ويخصمه → 5. الطاولة تتحول لـ `OCCUPIED` → 6. المطبخ يستقبل `order:new` لحظيًا |
| **Alternate Flow (A1)** | إذا كان أحد الأصناف غير متاح (`isAvailable: false`) → رفض الطلب بالكامل بخطأ `400` قبل أي خصم من المخزون |
| **Exception Flow (E1)** | إذا كانت الكمية المطلوبة من أي مكوّن أكبر من `quantityInStock` → رفض الطلب بالكامل بخطأ `409 Insufficient stock`، والـ Transaction تُلغى بالكامل (Rollback) — لا يُنشأ طلب جزئي أبدًا |
| **Postcondition** | طلب جديد بحالة `PENDING`، مخزون محدَّث، طاولة `OCCUPIED`، إشعار لحظي وصل للمطبخ |

### UC-02: تحديث حالة الطلب من المطبخ (Kitchen Staff)
| البند | التفصيل |
|---|---|
| **Actor** | Kitchen Staff |
| **Precondition** | يوجد طلب بحالة `PENDING` أو `PREPARING` مرئي على `/kitchen` |
| **Main Flow** | 1. طاقم المطبخ يضغط "بدء التحضير" (`PENDING → PREPARING`) → 2. عند الانتهاء يضغط "جاهز" (`PREPARING → READY`) → 3. كل انتقال يُطلق `order:statusUpdated` لغرفة الويترز |
| **Exception Flow (E1)** | محاولة الانتقال مباشرة من `PENDING` إلى `SERVED` (تخطي مراحل) → رفض بخطأ `422` عبر `isValidTransition()` في الـ Service Layer |
| **Postcondition** | حالة الطلب محدّثة، الويتر يرى التحديث فورًا بدون Refresh |

### UC-03: عرض القائمة عبر QR (Customer — بدون تسجيل دخول)
| البند | التفصيل |
|---|---|
| **Actor** | Customer (Anonymous) |
| **Precondition** | QR مطبوع وملصق على طاولة فعلية، `qrToken` صالح وغير محذوف |
| **Main Flow** | 1. العميل يمسح QR → 2. يُفتح Frontend #2 على `/menu/:qrToken` → 3. استدعاء `GET /menu/public/:qrToken` → 4. عرض قائمة الفرع مصنّفة حسب `category` |
| **Exception Flow (E1)** | `qrToken` غير موجود (طاولة محذوفة) → توجيه لصفحة `NotFound.tsx` برسالة واضحة |
| **Postcondition** | لا يوجد أي تعديل على قاعدة البيانات — العملية بالكامل Read-Only |

### UC-04: حجز طاولة (Waiter أو Manager بالنيابة عن عميل هاتفيًا)
| البند | التفصيل |
|---|---|
| **Actor** | Waiter/Staff, Branch Manager |
| **Precondition** | الطاولة موجودة ضمن نفس الفرع |
| **Main Flow** | 1. إدخال بيانات العميل والتاريخ/الوقت المطلوب → 2. `POST /reservations` → 3. الـ Backend يشغّل `checkReservationConflict()` (القسم 8.2) → 4. عند عدم التعارض يُنشأ الحجز بحالة `CONFIRMED` |
| **Exception Flow (E1)** | يوجد حجز آخر على نفس الطاولة يتقاطع زمنيًا ضمن نافذة 120 دقيقة → رفض بخطأ `409 Conflict` |
| **Postcondition** | حجز جديد مسجَّل، لا تعارض ممكن على نفس الطاولة لاحقًا ضمن نفس النافذة الزمنية |

### UC-05: تنبيه نقص المخزون (Automated + Branch Manager)
| البند | التفصيل |
|---|---|
| **Actor** | النظام (Cron Job) → Branch Manager (مستقبِل) |
| **Precondition** | `quantityInStock` لعنصر ما أصبح أقل من `reorderThreshold` بعد أي عملية خصم |
| **Main Flow** | 1. عقب كل خصم مخزون ضمن `createOrder` (القسم 8.1) → 2. فحص فوري: `if (quantityInStock < reorderThreshold)` → 3. بث `inventory:lowStock` لغرفة `branch:{id}:admin` → 4. تجميع دوري إضافي كل ساعة عبر `node-cron` لضمان عدم فوات أي حالة (مثال: تعديل يدوي للمخزون خارج تدفق الطلبات) |
| **Postcondition** | Branch Manager يستقبل Toast لحظي + السجل متاح لاحقًا عبر `GET /reports/stock-alerts` |

### UC-06: عرض تقرير المبيعات اليومية (Branch Manager)
| البند | التفصيل |
|---|---|
| **Actor** | Branch Manager, Super Admin |
| **Precondition** | يوجد طلب واحد على الأقل بحالة `PAID` لليوم المطلوب |
| **Main Flow** | 1. فتح `/reports` → 2. اختيار التاريخ → 3. `GET /reports/daily-sales?branchId=&date=` → 4. عرض Line Chart (Recharts) لإجمالي المبيعات وBar Chart لأكثر الأصناف مبيعًا |
| **Alternate Flow (A1)** | لا توجد طلبات مدفوعة لهذا اليوم → عرض حالة "لا توجد بيانات" بدل رسم بياني فارغ مضلِّل |
| **Postcondition** | لا تعديل على البيانات — تقرير Read-Only مبني على Aggregation Query |

### UC-07: مقارنة أداء الفروع (Super Admin حصريًا)
| البند | التفصيل |
|---|---|
| **Actor** | Super Admin فقط |
| **Precondition** | يوجد أكثر من فرع نشط (`isActive: true`) في النظام |
| **Main Flow** | 1. فتح `/branches` → 2. `GET /reports/branches-comparison` → 3. عرض جدول/رسم بياني يقارن المبيعات وعدد الطلبات لكل فرع خلال نفس النطاق الزمني |
| **Exception Flow (E1)** | مستخدم بدور `BRANCH_MANAGER` يحاول الوصول لهذا الـ Endpoint مباشرة (تجاوز الفرونت) → رفض `403 Forbidden` من الـ Backend، بصرف النظر عن حالة الـ Route Guard في الفرونت |
| **Postcondition** | لا تعديل على البيانات — عملية تحليلية بحتة |

---

*نهاية المستند — الإصدار v4.0. يشمل الآن: TypeScript الكامل، Frontend مزدوج (Admin Panel + Customer Menu App)، سيناريوهات عمل مفصّلة لكل Role (القسم 11.6–11.9)، وحالات استخدام رسمية (القسم 16) جاهزة لبناء اختبارات القبول. جاهز كنقطة انطلاق كاملة لتصميم Prisma Migrations وبدء التطوير الفعلي بـ Express.js + TypeScript + PostgreSQL + React.*
