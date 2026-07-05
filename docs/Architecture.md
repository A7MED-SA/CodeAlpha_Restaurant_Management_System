# Architecture Document
## نظام إدارة مطعم (Restaurant Management System) — Multi-Branch Edition

| البند | التفاصيل |
|---|---|
| المستند المرجعي | Restaurant_Management_System_PRD.md (v4.0) |
| الإصدار | v1.0 |
| التاريخ | 2026-07-04 |
| النمط المعماري | Modular Monolith (Backend) + Layered Architecture + Event-Driven Layer (Socket.io) |

---

## 1. الأهداف المعمارية (Architectural Goals & Constraints)

| الهدف | كيف تحقّقه المعمارية |
|---|---|
| **Strong Consistency** في العمليات المالية والمخزون | Prisma `$transaction` على مستوى الـ Service Layer لكل عملية متعددة الخطوات |
| **Data Isolation** بين الفروع (Multi-Tenancy per Branch) | `branchId` إلزامي في كل جدول عملياتي + فرض الفلترة على مستوى Middleware مركزي، وليس على مستوى كل Controller بمفرده |
| **Low Latency للتحديثات التشغيلية** (المطبخ ↔ الويتر) | طبقة Event-Driven منفصلة (Socket.io) بجانب REST، بدل الاعتماد على Polling |
| **Type-Safety من طرف لطرف** | TypeScript + Prisma (types من DB) + Zod (types من طبقة التحقق) + مشاركة الأنواع عبر `packages/shared-types` |
| **قابلية الاستبدال (Replaceability)** | Layered Architecture تفصل الـ Business Logic عن تفاصيل الـ ORM/Framework، بحيث يمكن استبدال Express لاحقًا دون إعادة كتابة الـ Services |
| **الأمان بمبدأ Defense in Depth** | لا طبقة واحدة مسؤولة عن الحماية — كل طبقة (Route Guard → Middleware → Service → DB Constraint) تفرض نفس القاعدة بشكل مستقل |

> **قرار معماري جوهري:** تم اختيار **Modular Monolith** لا Microservices لهذه المرحلة. السبب: حجم الفريق المتوقع وتعقيد النطاق الحالي لا يبرران تكلفة التنسيق بين خدمات موزعة (Distributed Transactions, Service Discovery, Network Latency)، بينما الفصل الداخلي بالموديولات (`modules/orders`, `modules/inventory`...) يحافظ على حدود واضحة (Bounded Contexts) تسمح بالانتقال لـ Microservices مستقبلًا إذا استدعت الحاجة (مثال: فصل موديول Reports كخدمة تحليلية منفصلة عند نمو حجم البيانات).

---

## 2. مخطط السياق العام (System Context Diagram)

```
                         ┌────────────────────────┐
                         │   Branch Manager /      │
                         │   Waiter / Kitchen       │
                         │   (Staff — Authenticated)│
                         └───────────┬─────────────┘
                                     │ HTTPS + WSS
                                     ▼
                    ┌───────────────────────────────┐
                    │   Frontend #1: Admin Panel     │
                    │   React + TypeScript + Tailwind│
                    └───────────────┬───────────────┘
                                     │ REST (JWT) + Socket.io
                                     ▼
        ┌─────────────────────────────────────────────────────┐
        │                  Express.js API (TS)                 │
        │  Routes → Middleware → Controller → Service → Prisma │
        └───────────┬───────────────────────────────┬─────────┘
                     │                               │
                     ▼                               ▼
          ┌─────────────────────┐         ┌────────────────────┐
          │   PostgreSQL 16      │         │   Redis (Cache +    │
          │   (Source of Truth)  │         │   Socket.io Adapter)│
          └─────────────────────┘         └────────────────────┘
                     ▲
                     │ REST (Read-Only, No Auth)
                     │
                    ┌┴──────────────────────────────┐
                    │  Frontend #2: Customer Menu App │
                    │  React + TypeScript + Tailwind  │
                    └───────────────┬────────────────┘
                                     │ HTTPS (GET only)
                                     ▼
                         ┌────────────────────────┐
                         │   Customer (Anonymous)   │
                         │   عبر مسح QR Code         │
                         └────────────────────────┘
```

> **ملاحظة على السهم من Frontend #2 إلى الـ API:** خط واحد فقط بالاتجاهين (Request/Response) بدون Socket.io — هذا يعكس قرار القسم 11 في الـ PRD: تطبيق العميل Read-Only بحت ولا يحتاج قناة اتصال دائمة.

---

## 3. طبقات المعمارية (Layered Architecture — Backend)

### 3.1 المخطط التفصيلي للطبقات

```
┌──────────────────────────────────────────────────────────────────┐
│ 1. Transport Layer          Express Router (routes/*.ts)          │
├──────────────────────────────────────────────────────────────────┤
│ 2. Cross-Cutting Middleware  Auth (JWT) → BranchScope → Zod        │
│                              Validation → Rate Limiting            │
├──────────────────────────────────────────────────────────────────┤
│ 3. Controller Layer          يستقبل Request مُتحقَّق منه بالفعل،    │
│                              يستدعي Service واحد، يُشكّل Response    │
├──────────────────────────────────────────────────────────────────┤
│ 4. Service Layer (Business Logic)                                 │
│    - Order Processing        - Inventory Deduction                │
│    - Reservation Conflict    - Report Aggregation                 │
│    - State Machine Enforcement (Order Status)                     │
├──────────────────────────────────────────────────────────────────┤
│ 5. Data Access Layer         Prisma Client ($transaction, findMany,│
│                              update, aggregate)                    │
├──────────────────────────────────────────────────────────────────┤
│ 6. Persistence Layer         PostgreSQL 16 (ACID, Row Locking)     │
├──────────────────────────────────────────────────────────────────┤
│ (Parallel) Event Layer       Socket.io Emitter → Rooms per Branch  │
└──────────────────────────────────────────────────────────────────┘
```

### 3.2 قاعدة الاعتمادية (Dependency Rule)

كل طبقة تعتمد فقط على الطبقة الأدنى منها مباشرة، ولا تُسمَح بأي قفزة (مثال: Controller لا يستدعي Prisma مباشرة):

```
Controller ──depends on──▶ Service ──depends on──▶ Prisma Client
```

> **لماذا هذا القيد؟** لو استدعى الـ Controller الـ Prisma مباشرة، يصبح منطق الأعمال (مثل فحص المخزون قبل الخصم) موزّعًا بين طبقتين، مما يصعّب اختباره منفردًا (Unit Testing) ويجعل أي تغيير مستقبلي في مصدر البيانات (تبديل PostgreSQL بمصدر آخر مثلًا) يتطلب تعديل كل Controller بدل تعديل Service واحد.

### 3.3 مسؤولية كل طبقة (Single Responsibility بين الطبقات)

| الطبقة | تفعل | لا تفعل |
|---|---|---|
| Middleware | تتحقق من الهوية، الصلاحية، شكل البيانات | لا تحتوي منطق أعمال (مثل حساب الإجمالي) |
| Controller | تستقبل/تُرجع HTTP، تستدعي Service، تُحوّل الأخطاء لأكواد HTTP | لا تنفّذ استعلامات DB مباشرة، لا تحتوي شروط عمل |
| Service | كل منطق الأعمال، التحقق من القواعد، الـ Transactions | لا تعرف شيئًا عن `req`/`res` (قابلة لإعادة الاستخدام خارج HTTP، مثال: Cron Job) |
| Prisma Client | تنفيذ الاستعلامات فقط | لا تحتوي قرارات عمل (مثال: هل الكمية كافية؟) |

---

## 4. معمارية قاعدة البيانات (Database Architecture)

### 4.1 مخطط العلاقات (ER Overview)

```
Branch (1) ───< (N) User
Branch (1) ───< (N) Table ───< (N) Reservation
Branch (1) ───< (N) MenuItem ───< (N) MenuItemIngredient >─── (N) InventoryItem
Branch (1) ───< (N) Order ───< (N) OrderItem >─── (1) MenuItem
Table  (1) ───< (N) Order
```

- **العلاقة الجوهرية للاتساق المالي:** `MenuItem ←→ InventoryItem` عبر جدول الربط `MenuItemIngredient` (Many-to-Many مع حقل إضافي `quantityUsed`) — هذا التصميم (Association Object Pattern) ضروري لأن العلاقة نفسها تحمل بيانات (الكمية المستهلكة)، وليست مجرد ربط بسيط.
- **فهرسة مركّبة:** `Order` مفهرس على `[branchId, status]` لأن أكثر استعلام تكرارًا في النظام هو "أعطني كل الطلبات النشطة لفرع معيّن" (`OrdersBoard`، `KitchenDisplay`).

### 4.2 استراتيجية العزل متعدد الفروع (Multi-Branch Isolation Strategy)

| الأسلوب | التطبيق في هذا النظام |
|---|---|
| **Shared Database, Shared Schema, Row-Level Scoping** | تم اختياره هنا (بدل Database-per-Branch أو Schema-per-Branch) |
| السبب | عدد الفروع المتوقع لا يبرر تعقيد إدارة اتصالات متعددة لقواعد بيانات منفصلة؛ الفهرسة المركّبة على `branchId` تكفي للأداء عند هذا الحجم |
| نقطة الفرض | Middleware واحد (`branchScope.ts`) يُدخل شرط `WHERE branchId = :tokenBranchId` تلقائيًا في كل استعلام قبل وصوله لأي Service |
| نقطة الفشل الآمن (Fail-Safe) | إذا فشل الـ Middleware في استخراج `branchId` من التوكن → رفض الطلب بالكامل (`401`)، لا الرجوع لعرض بيانات كل الفروع كـ Default |

> **بديل مرفوض وسبب الرفض:** Database-per-Branch كان يوفر عزلًا أقوى فيزيائيًا، لكنه يعني Migration منفصلة لكل فرع جديد، واستعلامات التقارير المجمّعة (`branches-comparison`) تتطلب Federated Queries معقدة عبر قواعد بيانات متعددة — تكلفة غير مبرَّرة عند هذا الحجم من المشروع.

---

## 5. معمارية المعاملات والاتساق (Transaction & Consistency Architecture)

### 5.1 نموذج التعامل مع الـ Race Conditions

المشكلة الحرجة: طلبان متزامنان يحاولان خصم نفس عنصر المخزون في نفس اللحظة.

```
Request A: SELECT quantityInStock (= 5) → check (needs 3) → OK
Request B: SELECT quantityInStock (= 5) → check (needs 4) → OK   ← بدون Transaction: كلاهما ينجح خطأً (المجموع 7 > 5)
```

**الحل المعماري:** كل عملية `createOrder` تُنفَّذ داخل `prisma.$transaction()`، والذي يعتمد على **Row-Level Locking** الافتراضي في PostgreSQL — بمجرد أن تبدأ Transaction A في تحديث صف `InventoryItem`، تُحجب Transaction B عن قراءة/تعديل نفس الصف حتى تكتمل A أو تُلغى (Rollback)، فتُعيد B القراءة بالقيمة المحدَّثة فعليًا.

### 5.2 حدود الـ Transaction (Transaction Boundary)

```
BEGIN TRANSACTION
   ├─ SELECT Table (تحقق من وجودها وانتمائها للفرع)
   ├─ LOOP لكل عنصر في الطلب:
   │    ├─ SELECT MenuItem + Ingredients
   │    ├─ فحص الكمية المتوفرة لكل مكوّن
   │    └─ UPDATE InventoryItem (decrement)
   ├─ INSERT Order + OrderItems
   └─ UPDATE Table (status = OCCUPIED)
COMMIT   ← أو ROLLBACK الكامل عند أي استثناء في أي خطوة
```

> **قرار تصميمي:** الفحص (Check) والخصم (Decrement) لكل مكوّن يحدثان معًا داخل نفس الحلقة قبل الانتقال للمكوّن التالي، لا في مرحلتين منفصلتين (فحص الكل ثم خصم الكل) — هذا يقلل نافذة الزمن التي قد يتغيّر فيها المخزون بين الفحص والخصم لنفس العنصر (TOCTOU — Time-of-Check to Time-of-Use)، رغم أن الحماية الأساسية تظل من الـ Transaction Lock نفسه.

### 5.3 آلة الحالة كعقد اتساق (State Machine as a Consistency Contract)

انتقالات حالة الطلب ليست مجرد Enum؛ هي عقد يمنع تناقضات منطقية (مثال: طلب `PAID` لا يمكن إلغاؤه). يُفرض هذا العقد في **نقطة واحدة فقط** (`isValidTransition()` داخل `orders/service.ts`)، بحيث لا يوجد أي مسار آخر (لا Controller، لا Route منفصل) يمكنه تغيير حالة الطلب متجاوزًا هذه الدالة.

---

## 6. معمارية الأمان (Security Architecture — Defense in Depth)

```
┌─────────────────────────────────────────────────────────────┐
│ Layer 1: Frontend Route Guards        UX فقط — لا يُعتمَد عليه │
├─────────────────────────────────────────────────────────────┤
│ Layer 2: JWT Auth Middleware          يتحقق من صلاحية التوكن   │
├─────────────────────────────────────────────────────────────┤
│ Layer 3: Branch Scope Middleware      يفرض عزل بيانات الفرع    │
├─────────────────────────────────────────────────────────────┤
│ Layer 4: Role-Based Authorization     يتحقق من الدور لكل Route │
├─────────────────────────────────────────────────────────────┤
│ Layer 5: Zod Validation               يمنع بيانات مشوَّهة/خبيثة │
├─────────────────────────────────────────────────────────────┤
│ Layer 6: Service-Level Business Rules يفرض isValidTransition,  │
│                                        Stock Checks, إلخ       │
├─────────────────────────────────────────────────────────────┤
│ Layer 7: Database Constraints         @@unique, Foreign Keys,  │
│                                        NOT NULL على مستوى DB    │
└─────────────────────────────────────────────────────────────┘
```

> **المبدأ الحاكم:** أي طبقة من الطبقات أعلاه يجب أن تفترض فشل كل الطبقات السابقة لها. مثال: طبقة 6 (Service) تُعيد التحقق من `branchId` الخاص بالطاولة حتى لو كانت طبقة 3 قد فحصته بالفعل — لأن الثقة العمياء بطبقة سابقة تحوّل أي ثغرة فيها إلى اختراق كامل للنظام.

### 6.1 تدفق المصادقة (Authentication Flow)

```
1. POST /auth/login { email, password }
2. Backend: bcrypt.compare(password, passwordHash)
3. عند النجاح: إصدار Access Token (15 دقيقة) + Refresh Token (7 أيام)
4. كل طلب لاحق: Authorization: Bearer <Access Token>
5. عند انتهاء صلاحية Access Token: POST /auth/refresh باستخدام Refresh Token
6. Refresh Token مخزَّن بصيغة HttpOnly Cookie (وليس LocalStorage) لتقليل خطر XSS
```

### 6.2 اعتبارات أمان QR (مرجع: القسم 10.2 في الـ PRD)
- `qrToken`: UUID v4 عشوائي — مساحة القيم الممكنة (2^122 تقريبًا) تجعل هجوم التخمين (Brute Force) غير عملي.
- Endpoint القائمة العامة محمي بـ Rate Limiting منفصل (أكثر تساهلًا من باقي الـ API لأنه بلا مصادقة، لكن كافٍ لمنع Scraping آلي).

---

## 7. المعمارية اللحظية (Real-Time Architecture — Socket.io)

### 7.1 استراتيجية التوسع الأفقي (Horizontal Scaling Readiness)

مشكلة معروفة: Socket.io بشكل افتراضي يحتفظ بحالة الاتصال (Connection State) في ذاكرة الـ Instance نفسه. لو تم تشغيل أكثر من نسخة (Instance) من الـ API خلف Load Balancer، فرسالة مُرسَلة من Instance A لن تصل لعميل متصل بـ Instance B.

**الحل المعماري (مخطَّط له، وليس Day-1 requirement):** استخدام `@socket.io/redis-adapter` بحيث تُنشر كل رسالة Socket.io عبر قناة Redis Pub/Sub، فتستقبلها كل الـ Instances وتُعيد بثّها لعملائها المتصلين محليًا.

```
Instance A ──emit──▶ Redis Pub/Sub ──▶ Instance B ──▶ عملاؤه المتصلون
                                   └──▶ Instance C ──▶ عملاؤه المتصلون
```

### 7.2 استراتيجية الغرف (Rooms) كآلية عزل + كفاءة

مرجع تفصيلي: القسم 9 و11.9 في الـ PRD. الملخص المعماري: التقسيم الهرمي للغرف (`branch:{id}` → `branch:{id}:kitchen` / `:waiters` / `:admin`) يحوّل مشكلة "من يستقبل ماذا" من منطق يُطبَّق على الـ Client (فلترة بعد الاستقبال) إلى قرار يُتخذ عند البث نفسه (فلترة قبل الإرسال) — وهو أكفأ شبكيًا وأكثر أمانًا (Client لا يستقبل أصلًا بيانات لا يفترض أن يراها، بدل الاعتماد على إخفائها في الواجهة فقط).

### 7.3 آلية Fallback عند ضعف الاتصال

مرجع: قسم المخاطر (15) في الـ PRD. معماريًا، `useOrdersSocket` على الـ Frontend يُستكمَل بـ React Query الذي يعيد التحقق (Refetch) دوريًا (`refetchInterval`) كطبقة أمان لا تعتمد على استمرارية اتصال الـ WebSocket — هذا نمط **Graceful Degradation**: فقدان القناة اللحظية لا يعني توقف النظام، بل رجوعًا مؤقتًا لـ Polling أبطأ.

---

## 8. معمارية الواجهات الأمامية (Frontend Architecture)

### 8.1 نمط الفصل بين التطبيقين

مرجع تفصيلي: القسم 11 في الـ PRD. القرار المعماري الأساسي: **Two Independent SPAs في نفس الـ Monorepo**، وليس تطبيق واحد بمسارات عامة/خاصة. الفائدة المعمارية (وليس فقط التنظيمية): كل تطبيق له Build Pipeline مستقل (`vite build` منفصل)، بحيث تحليل الحزمة (Bundle Analysis) لتطبيق العميل لا يحتوي إطلاقًا على كود صفحات الإدارة، حتى كنص Dead Code غير منفَّذ.

### 8.2 إدارة الحالة (State Management Strategy)

| نوع الحالة | الأداة | السبب |
|---|---|---|
| Server State (بيانات من الـ API) | React Query | Caching, Invalidation, Deduplication تلقائي للطلبات المتكررة |
| Ephemeral UI State (مثال: Cart مؤقت في `OrderForm`) | `useState` محلي | الحالة لا تُشارَك بين Components أخرى ولا تحتاج للاستمرار بعد إغلاق الـ Modal |
| Auth State (المستخدم الحالي) | Context API بسيط (`useAuth`) | حالة عالمية لكن بسيطة الشكل (Object صغير)، لا تبرر أداة أثقل مثل Redux |

> **قرار مرفوض:** لم يُستخدَم Redux أو Zustand — النظام لا يحتوي حالة UI معقدة مشتركة بين Components بعيدة عن بعضها بما يبرر Global State Store؛ كل الحالة إما Server State (تديره React Query أفضل من أي Store يدوي) أو حالة محلية بسيطة.

### 8.3 التحقق المزدوج (Client + Server Validation) دون ازدواج المصدر

مرجع: `packages/shared-types` (القسم 4.2 في الـ PRD). معماريًا هذا يحل مشكلة كلاسيكية في الأنظمة ثنائية الطبقة: بدل صيانة نسختين من قواعد التحقق (واحدة في الفرونت لتجربة مستخدم فورية، وأخرى في الباك اند للأمان)، تُعرَّف مرة واحدة (Zod Schema) وتُستورَد في كلا الطرفين — أي تغيير في قاعدة عمل (مثال: تقليل الحد الأقصى لعدد الضيوف في الحجز) ينعكس تلقائيًا في الطرفين من مصدر واحد.

---

## 9. معمارية النشر (Deployment Architecture)

### 9.1 استراتيجية الـ Containers

```
docker-compose.yml
   ├── service: api            (Dockerfile متعدد المراحل: builder → runner)
   ├── service: admin-panel    (Nginx يخدم الملفات الثابتة الناتجة عن vite build)
   ├── service: customer-menu  (Nginx منفصل، Bundle أصغر بكثير)
   ├── service: postgres       (Volume دائم للبيانات)
   └── service: redis          (Cache + Socket.io Adapter مستقبلًا)
```

### 9.2 مثال Dockerfile متعدد المراحل (Backend)

```dockerfile
# apps/api/Dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json tsconfig.json ./
COPY prisma ./prisma
RUN npm ci
COPY src ./src
RUN npx prisma generate && npm run build   # tsc → dist/

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
EXPOSE 4000
CMD ["node", "dist/server.js"]
```

> **لماذا Multi-stage Build؟** مرحلة `builder` تحتوي `typescript`, `@types/*`, وكل أدوات التطوير كـ `devDependencies` — هذه غير مطلوبة في الإنتاج وتضخّم حجم الـ Image بلا داعٍ وتوسّع سطح الهجوم (Attack Surface). مرحلة `runner` تنسخ فقط الناتج المُصرَّف (`dist/`) وحزم الإنتاج.

### 9.3 متغيرات البيئة الحرجة (Environment Boundaries)

| المتغيّر | الوصف | ملاحظة أمنية |
|---|---|---|
| `DATABASE_URL` | اتصال PostgreSQL | لا يُدرَج أبدًا في الكود أو الـ Git History |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | مفتاحان منفصلان لكل نوع توكن | فصلهما يمنع أن اختراق أحدهما يُبطل الآخر تلقائيًا |
| `CUSTOMER_MENU_APP_URL` | يُستخدَم داخل QR Generator فقط | يجب أن يكون Domain الإنتاج الصحيح، لا `localhost` |
| `CORS_ALLOWED_ORIGIN` | يقتصر على دومين الـ Admin Panel فقط | Frontend #2 لا يحتاج CORS مفتوح لأنه لا يستدعي إلا Endpoint واحد عام |

---

## 10. سجل القرارات المعمارية (Architecture Decision Records — ADR Summary)

| # | القرار | البديل المرفوض | السبب |
|---|---|---|---|
| ADR-01 | PostgreSQL + Prisma بدل MongoDB | MongoDB + Mongoose | العلاقات المعقدة (Order↔Inventory↔Menu عبر جدول ربط) تحتاج JOINs وACID حقيقي، لا مستندات مضمَّنة |
| ADR-02 | Modular Monolith بدل Microservices | Microservices منذ البداية | لا يوجد مبرر تشغيلي حاليًا لتعقيد Distributed Systems عند هذا الحجم |
| ADR-03 | Shared DB + Row-Level Scoping بدل Database-per-Branch | عزل فيزيائي كامل لكل فرع | تكلفة الـ Migrations والتقارير المجمّعة عبر فروع متعددة أعلى من الفائدة عند الحجم الحالي |
| ADR-04 | تطبيقان Frontend منفصلان بدل تطبيق واحد | Route عام داخل الـ Admin Panel | منع تسريب كود الإدارة لحزمة العميل + تقليل زمن التحميل الأول للعميل |
| ADR-05 | Socket.io بدل Server-Sent Events (SSE) أو Polling فقط | SSE / Polling | الحاجة لاتصال ثنائي الاتجاه لاحقًا (مثال: Typing Indicators مستقبلية) + دعم Rooms الجاهز في Socket.io |
| ADR-06 | Zod بدل Joi | Joi / express-validator | استنتاج الأنواع التلقائي (`z.infer`) يلغي الحاجة لصيانة Interfaces منفصلة، وهو حاسم في مشروع TypeScript-first |

---

*نهاية مستند الـ Architecture — v1.0. يُقرأ جنبًا إلى جنب مع `Restaurant_Management_System_PRD.md` (للمتطلبات الوظيفية) و`UseCases.md` (لسيناريوهات الاستخدام التفصيلية).*
