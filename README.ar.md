# نظام إدارة مطعم — النسخة متعددة الفروع (Multi-Branch)

> **Also available in [English](README.md)**

نظام متكامل (Full-Stack) لإدارة المطاعم مبني بمعمارية **Modular Monolith** مع تطبيقَي Frontend مستقلَين. يدير فروع متعددة مع صلاحيات أدوار مختلفة، وتحديثات لحظية عبر Socket.io، وقوائم QR لكل طاولة، وإدارة مخزون، وتقارير تحليلية.

---

## 🧭 المحتويات

- [نظرة عامة على المعمارية](#نظرة-عامة-على-المعمارية)
- [تقنيات المشروع](#تقنيات-المشروع)
- [هيكل المشروع](#هيكل-المشروع)
- [سير عمل النظام](#سير-عمل-النظام)
- [الأدوار والصلاحيات](#الأدوار-والصّلاحيات)
- [دورة حياة الطلب (Order)](#دورة-حياة-الطلب-order)
- [تشغيل المشروع](#تشغيل-المشروع)
  - [المتطلبات الأساسية](#المتطلبات-الأساسية)
  - [التنصيب](#التنصيب)
  - [إعداد قاعدة البيانات](#إعداد-قاعدة-البيانات)
  - [تشغيل النظام](#تشغيل-النظام)
  - [بيانات تجريبية (Seed)](#بيانات-تجريبية-seed)
- [الأوامر المتاحة](#الأوامر-المتاحة)
- [توثيق API](#توثيق-api)
- [الاختبارات](#الاختبارات)
- [ترتيب الموديولات](#ترتيب-الموديولات)

---

## نظرة عامة على المعمارية

```
                         ┌────────────────────────┐
                         │   لوحة تحكم الموظفين    │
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
           │    PostgreSQL 16     │         │   Socket.io (بث    │
           │   (مصدر البيانات)    │         │   لحظي للأحداث)    │
           └─────────────────────┘         └────────────────────┘
                      ▲
                      │ HTTPS (قراءة فقط، بدون مصادقة)
                      │
                     ┌┴──────────────────────────────┐
                     │  قائمة الطعام للعميل (عبر QR)   │
                     └───────────────┬────────────────┘
                                      │
                                      ▼
                          ┌────────────────────────┐
                          │  العميل (بدون تسجيل)    │
                          │  يمسح QR Code الطاولة   │
                          └────────────────────────┘
```

الـ Backend مبني على **معمارية الطبقات (Layered Architecture)**:

| الطبقة | المسؤولية |
|---|---|
| **Route** | ربط المسارات HTTP + ترتيب Middleware |
| **Middleware** | المصادقة (JWT)، عزل الفرع (`branchScope`)، التحقق (Zod) |
| **Controller** | استقبال الطلب المُتحقَّق منه، استدعاء Service واحد، تشكيل الرد |
| **Service** | منطق الأعمال، معاملات Prisma (`$transaction`)، آلة الحالة |
| **Data Access** | Prisma Client للاستعلامات والتجميعات |

Socket.io يعمل كـ **طبقة أحداث (Event Layer)** موازية للتحديثات اللحظية بين المطبخ والنُدُل.

---

## تقنيات المشروع

| الطبقة | التقنية |
|---|---|
| Backend | Node.js, Express.js, TypeScript |
| قاعدة البيانات | PostgreSQL 16 + Prisma ORM |
| التحقق | Zod (مع `z.infer` لاستنتاج أنواع TypeScript تلقائيًا) |
| المصادقة | JWT (Access: 15 دقيقة، Refresh: 7 أيام في HttpOnly Cookie) |
| البث اللحظي | Socket.io مع Rooms لكل فرع |
| لوحة التحكم | React 19, Vite, Tailwind CSS 4, React Router v6, TanStack React Query, Recharts |
| قائمة العميل | React 19, Vite, Tailwind CSS 4, React Router v6 |
| مشترك | `packages/shared-types` — مخططات Zod مشتركة بين API ولوحة التحكم |
| الاختبارات | Jest + Supertest (API)، Vitest + React Testing Library (Frontends) |

---

## هيكل المشروع

```
restaurant-management-system/
├── apps/
│   ├── api/                    # Backend — Express.js + TypeScript + Prisma
│   │   ├── prisma/
│   │   │   ├── schema.prisma   # مخطط قاعدة البيانات الكامل
│   │   │   └── seed-demo.ts    # بيانات تجريبية
│   │   └── src/
│   │       ├── modules/        # موديولات الميزات (auth, orders, menu, inventory...)
│   │       ├── middlewares/     # Auth, branchScope, errorHandler, validate
│   │       ├── config/         # env, prisma client, swagger
│   │       └── utils/          # AppError, helpers
│   ├── admin-panel/            # Frontend #1 — لوحة تحكم الموظفين (يتطلب تسجيل دخول)
│   │   └── src/
│   │       ├── pages/          # صفحات المسارات
│   │       ├── components/     # مكونات UI قابلة لإعادة الاستخدام
│   │       ├── services/       # دوال استدعاء API
│   │       ├── hooks/          # useAuth, hooks مخصصة
│   │       └── utils/          # استخراج الأخطاء، أدوات مساعدة
│   └── customer-menu/          # Frontend #2 — قائمة طعام عمومية عبر QR (بدون مصادقة)
│       └── src/
│           ├── pages/          # MenuView, NotFound
│           ├── components/     # MenuItemCard, CategoryTabs, LoadingSkeleton
│           └── services/       # publicMenuClient (fetch بسيط)
├── packages/
│   └── shared-types/           # مخططات Zod مشتركة
├── docs/                       # التوثيق الكامل (PRD, Architecture, Plans, UseCases)
├── README.md                   # النسخة الإنجليزية
├── README.ar.md                # هذا الملف
└── AGENTS.md                   # إرشادات المساعدات الذكية
```

---

## سير عمل النظام

### 1. لوحة تحكم الموظفين

```
تسجيل دخول → إصدار JWT → القائمة الجانبية تتكيف حسب الدور
  ├─ SUPER_ADMIN:    Branches, Users, Tables, Menu, Inventory, Orders, Kitchen, Reports
  ├─ BRANCH_MANAGER: Tables, Menu, Inventory, Orders, Kitchen, Reports
  ├─ WAITER:         Tables, Orders, Reservations
  └─ KITCHEN:        Kitchen (تذاكر الطلبات اللحظية)
```

### 2. قائمة العميل عبر QR

```
1. المدير يطبع QR Code من صفحة Tables
2. العميل يمسح QR → يفتح http://localhost:5174/menu/:qrToken
3. تطبيق العميل يجيب القائمة عبر GET /api/v1/menu/public/:qrToken
4. العميل يتصفح القائمة حسب التصنيف (قراءة فقط، بدون تسجيل)
```

### 3. التحديثات اللحظية (Socket.io)

- المطبخ يبدأ التحضير → الحالة PREPARING → بث لكل النُدُل في نفس الفرع
- النادل يحدد SERVED → بث للمطبخ
- لوحة الطلبات تتحدث تلقائيًا بدون إعادة تحميل الصفحة

---

## الأدوار والصّلاحيات

| الدور | النطاق | الصلاحيات |
|---|---|---|
| **SUPER_ADMIN** | كل الفروع | إدارة الفروع والمستخدمين والمخزون والقوائم والطاولات؛ تقارير كل الفروع |
| **BRANCH_MANAGER** | فرع واحد | إدارة مخزون الفرع وقوائمه وطاولاته وطلباته؛ تقارير الفرع |
| **WAITER** | فرع واحد | إنشاء/تعديل الطلبات، تغيير حالة الطاولة، عرض القائمة، إدارة الحجوزات |
| **KITCHEN** | فرع واحد | عرض الطلبات الواردة، تحديث حالة التحضير (PREPARING → READY) |
| **العميل** | — | عرض القائمة عبر QR (بدون تسجيل دخول) |

---

## دورة حياة الطلب (Order)

```
PENDING ──► PREPARING ──► READY ──► SERVED ──► PAID
    │                                              ▲
    └──► CANCELLED (بواسطة المدير أو المشرف العام) │
                                                    │
                       الإيراد يُحتسب هنا ────────────┘
```

- **PENDING**: الطلب مُنشأ، المطبخ يشوفه
- **PREPARING**: المطبخ بدأ التحضير
- **READY**: الأكل جاهز للتقديم
- **SERVED**: الأكل وصل للطاولة
- **PAID**: تم الدفع → يُحتسب في تقارير الإيرادات
- **CANCELLED**: فقط أثناء PENDING/PREPARING (للمدير أو المشرف العام فقط)

---

## تشغيل المشروع

### المتطلبات الأساسية

- **Node.js** >= 20
- **PostgreSQL** 16 (أو Docker)
- **npm** 10+

### التنصيب

```bash
# نسخ المستودع
git clone <repo-url>
cd restaurant-management-system

# تثبيت كل الاعتماديات (workspaces)
npm install
```

### إعداد قاعدة البيانات

```bash
# الخيار A: باستخدام Docker (موصى به للتطوير)
docker compose up -d

# الخيار B: PostgreSQL يدوي
# أنشئ قاعدة بيانات باسم 'restaurant_db' وعدّل apps/api/.env

# تشغيل الترحيلات (migrations)
cd apps/api
npx prisma migrate dev --name init
```

### تشغيل النظام

تحتاج **ثلاث نوافذ طرفية**:

```bash
# الطرفية 1 — خادم API (منفذ 4000)
cd apps/api
npm run dev

# الطرفية 2 — لوحة التحكم (منفذ 5173)
cd apps/admin-panel
npm run dev

# الطرفية 3 — قائمة العميل (منفذ 5174)
cd apps/customer-menu
npm run dev
```

ثم افتح:
- **لوحة التحكم**: http://localhost:5173
- **قائمة العميل** (عبر QR): http://localhost:5174/menu/:qrToken
- **توثيق API** (Swagger): http://localhost:4000/api/v1/docs

### بيانات تجريبية (Seed)

```bash
cd apps/api
npm run prisma:seed:demo
`

تنشئ بيانات تجريبية لفرع **Main Branch Downtown**:

| المورد | التفاصيل |
|---|---|
| الفرع | Main Branch Downtown |
| المستخدمون | `manager@demo.com`، `waiter@demo.com`، `kitchen@demo.com` (كلمة السر: `demo123`) |
| الطاولات | 5 طاولات (1 محجوزة مع طلب تجريبي، 4 متاحة) |
| القائمة | 8 أصناف في 4 تصنيفات |
| المخزون | 5 أصناف مخزون |
| الطلبات | طلب واحد PENDING على الطاولة 1 |
| الحجوزات | حجزان قادمان |

---

## الأوامر المتاحة

### الجذر (Root)

| الأمر | الشرح |
|---|---|
| `npm run dev` | تشغيل خادم API |
| `npm run dev:admin` | تشغيل لوحة التحكم فقط |
| `npm run dev:customer` | تشغيل قائمة العميل فقط |
| `npm run test:api` | اختبارات API |
| `npm run test:admin` | اختبارات لوحة التحكم |

### API (`apps/api`)

| الأمر | الشرح |
|---|---|
| `npm run dev` | خادم تطوير مع إعادة تحميل تلقائي |
| `npm test` | تشغيل اختبارات Jest |
| `npx prisma studio` | متصفح قاعدة البيانات |
| `npx prisma migrate dev` | إنشاء ترحيل (migration) جديد |
| `npm run prisma:seed:demo` | تعبئة بيانات تجريبية |

### لوحة التحكم (`apps/admin-panel`)

| الأمر | الشرح |
|---|---|
| `npm run dev` | خادم Vite (منفذ 5173) |
| `npm test` | اختبارات Vitest |
| `npm run build` | بناء الإنتاج |

### قائمة العميل (`apps/customer-menu`)

| الأمر | الشرح |
|---|---|
| `npm run dev` | خادم Vite (منفذ 5174) |
| `npm test` | اختبارات Vitest |
| `npm run build` | بناء الإنتاج |

---

## توثيق API

توثيق Swagger التفاعلي متاح على `http://localhost:4000/api/v1/docs` عند تشغيل الخادم.

### أبرز النقاط

| الموديول | الطريقة | المسار | المصادقة |
|---|---|---|---|
| Auth | POST | `/api/v1/auth/login` | لا |
| Auth | POST | `/api/v1/auth/refresh` | Cookie |
| Users | GET | `/api/v1/users` | JWT |
| Branches | GET | `/api/v1/branches` | JWT |
| Tables | GET | `/api/v1/tables` | JWT |
| Menu | GET | `/api/v1/menu/public/:qrToken` | لا (عام) |
| Menu | GET | `/api/v1/menu` | JWT |
| Orders | POST | `/api/v1/orders` | JWT |
| Inventory | GET | `/api/v1/inventory` | JWT |
| Reports | GET | `/api/v1/reports/revenue` | JWT |

---

## الاختبارات

```bash
npm test -w apps/api          # API: 56+ اختبار (Jest + Supertest)
npm test -w apps/admin-panel   # لوحة التحكم: 69+ اختبار (Vitest + RTL)
npm test -w apps/customer-menu # قائمة العميل: اختبارات (Vitest + RTL)
```

### تغطية الاختبارات:
- **اختبارات وحدة**: آلة الحالة `isValidTransition()`، منطق الخدمات
- **اختبارات تكامل**: دورات طلب/استجابة HTTP كاملة عبر Supertest
- **اختبارات مكونات**: عرض مكونات React، تفاعلات المستخدم
- **المصادقة**: تدفق تسجيل الدخول، تجديد التوكن، صلاحيات الأدوار
- **عزل الفروع**: منع تسرب البيانات بين الفروع

---

## ترتيب الموديولات

النظام بُني بترتيب صارم للموديولات (كل موديول يعتمد على الذي قبله):

```
Auth → Branches/Users → Inventory → Menu → Tables/QR → Orders → Socket.io → Reports
```

**Orders** هو أكثر الموديولات تعقيدًا (يعتمد على Menu + Inventory + Tables معًا)، ولذلك بُني آخرًا بين الموديولات التشغيلية.

---

## 📚 التوثيق الكامل

جميع التوثيقات التفصيلية موجودة في مجلد [`docs/`](docs/):

| المستند | الشرح |
|---|---|
| [PRD (عربي)](docs/Restaurant_Management_System_PRD.md) | متطلبات المنتج الكاملة |
| [PRD (إنجليزي)](docs/Restaurant_Management_System_PRD_EN.md) | متطلبات المنتج الكاملة |
| [Architecture](docs/Architecture.md) | القرارات المعمارية للنظام |
| [Backend Plan](docs/Backend_Plan.md) | خطة تطوير الباك اند |
| [Frontend Plan](docs/Frontend_Plan.md) | خطة تطوير الفرونت |
| [Use Cases](docs/UseCases.md) | 27 حالة استخدام تغطي كل التدفقات |

---

## 🌐 Also Available In

- **[English](README.md)** — Read the README in English
