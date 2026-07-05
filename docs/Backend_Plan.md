# Backend Implementation Plan
## نظام إدارة مطعم (Restaurant Management System) — Multi-Branch Edition

| البند | التفاصيل |
|---|---|
| المستندات المرجعية | Restaurant_Management_System_PRD.md (v4.0), Architecture.md (v1.0), UseCases.md (v1.0) |
| الإصدار | v1.0 |
| التاريخ | 2026-07-04 |
| النطاق | `apps/api` فقط (Express.js + TypeScript + Prisma + PostgreSQL) |
| منهجية الترتيب | ترتيب المراحل يتبع **رسم بياني الاعتمادية بين الموديولات (Module Dependency Graph)**، وليس ترتيبًا اعتباطيًا — كل مرحلة تُبنى فقط على مراحل مكتملة فعليًا |

---

## 1. رسم بياني اعتمادية الموديولات (Module Dependency Graph)

قبل ترتيب المراحل، يجب تحديد أي موديول يعتمد على أي موديول آخر، لتفادي إعادة العمل لاحقًا:

```
Auth ──────────────┐
                    ▼
Branches ──────► Users
                    │
                    ▼
        ┌───────────┴────────────┐
        ▼                        ▼
    Inventory                  Tables (+ QR)
        │                        │
        ▼                        │
     Menu (يعتمد على             │
     Inventory عبر               │
     MenuItemIngredient)         │
        │                        │
        └───────────┬────────────┘
                     ▼
                  Orders  ◄────── (أعقد موديول: يعتمد على Menu + Inventory + Tables معًا)
                     │
                     ├──────────► Reservations (يعتمد على Tables فقط)
                     │
                     ▼
                Socket.io Layer (يعتمد على Orders + Inventory لبث الأحداث)
                     │
                     ▼
                  Reports (يعتمد على بيانات Orders/Inventory التاريخية)
```

> **الاستنتاج المعماري:** `Orders` هو الموديول الأكثر تعقيدًا لأنه نقطة تقاطع (Inventory ∩ Menu ∩ Tables)، ولذلك يجب أن يكون آخر موديول عملياتي يُبنى، لا أولها — بناؤه مبكرًا سيعني إعادة كتابة الـ Transaction الخاصة به مرتين عند تغيّر شكل `MenuItem` أو `Table`.

---

## 2. المرحلة 0: التأسيس (Foundation)

### 2.1 المهام

| # | المهمة | الناتج (Deliverable) |
|---|---|---|
| 0.1 | تهيئة Monorepo (`npm workspaces` أو `pnpm workspaces`) | `package.json` جذري + `apps/`, `packages/` |
| 0.2 | `tsconfig.base.json` بإعدادات `strict: true`, `noUncheckedIndexedAccess: true` | ملف إعدادات TS مشترك |
| 0.3 | تهيئة `apps/api` (Express + TypeScript) | `src/app.ts`, `server.ts` فارغَين لكن قابلَين للتشغيل |
| 0.4 | تهيئة Prisma (`npx prisma init`) + كتابة `schema.prisma` الكامل (راجع القسم 5 من الـ PRD) | `prisma/schema.prisma` جاهز |
| 0.5 | `docker-compose.yml` لتشغيل PostgreSQL + Redis محليًا | بيئة تطوير قابلة للتشغيل بأمر واحد |
| 0.6 | أول Migration (`npx prisma migrate dev --name init`) | جداول DB منشأة فعليًا |
| 0.7 | إعداد `packages/shared-types` (فارغ في البداية، يُملأ تدريجيًا) | Package قابل للاستيراد من `apps/api` |
| 0.8 | إعداد ESLint + Prettier + Husky (pre-commit: `tsc --noEmit` + `eslint`) | جودة كود مفروضة آليًا قبل كل commit |
| 0.9 | إعداد Jest + `ts-jest` + Supertest (بدون اختبارات فعلية بعد) | `npm test` يعمل ويُرجع "0 tests" بلا أخطاء |

### 2.2 معيار إنهاء المرحلة (Definition of Done)
- [ ] `npm run dev` يشغّل السيرفر محليًا ويستجيب على `GET /health` بـ `200 OK`
- [ ] `npx prisma studio` يعرض كل الجداول المعرَّفة في الـ Schema بدون أخطاء
- [ ] لا توجد أي أخطاء TypeScript (`tsc --noEmit`) على المشروع الفارغ

---

## 3. المرحلة 1: طبقة المصادقة والصلاحيات (Auth & Access — UC-01, UC-02, UC-06)

### 3.1 ترتيب التنفيذ الدقيق (لكل موديول تاليًا، هذا الترتيب الداخلي يتكرر)

```
1. schema.zod.ts     → تعريف قواعد التحقق أولًا (تصميم الـ Contract قبل التنفيذ)
2. service.ts        → منطق الأعمال (بدون معرفة بـ Express)
3. controller.ts      → ربط الـ Service بـ HTTP
4. route.ts           → تسجيل الـ Endpoints
5. tests/*.spec.ts    → اختبارات Unit للـ Service + Integration للـ Route
6. app.ts             → تسجيل الـ Router في التطبيق الرئيسي
```

> **لماذا هذا الترتيب تحديدًا؟** كتابة الـ Zod Schema أولًا تفرض التفكير في شكل البيانات والقيود (Contract-First Design) قبل الانشغال بالتفاصيل التقنية. كتابة الـ Service قبل الـ Controller تضمن أن منطق الأعمال قابل للاختبار بمعزل عن HTTP (Unit Test بدون تشغيل سيرفر فعلي).

### 3.2 المهام التفصيلية

| # | المهمة | مرجع UC | ملاحظة تقنية |
|---|---|---|---|
| 1.1 | `middlewares/errorHandler.ts` (Centralized) | — | يجب أن يوجد **قبل** أي Route فعلي، ليُغلِّف كل الأخطاء لاحقًا بصيغة موحّدة |
| 1.2 | `utils/AppError.ts` (Class مخصصة تحمل `statusCode`) | — | يُستخدَم في كل الموديولات التالية |
| 1.3 | `modules/auth/schema.zod.ts` (`loginSchema`, `registerSchema`) | UC-01, UC-06 | |
| 1.4 | `modules/auth/service.ts` (`login()`, `register()`, `refreshToken()`) | UC-01, UC-02, UC-06 | `bcrypt.hash()` عند التسجيل، `bcrypt.compare()` عند الدخول |
| 1.5 | `middlewares/auth.ts` (يتحقق من `Authorization: Bearer`) | UC-01 | يُرفق `req.user = { id, role, branchId }` |
| 1.6 | `middlewares/authorize.ts` (Role-Based Guard قابل لإعادة الاستخدام: `authorize(['SUPER_ADMIN'])`) | UC-06 (E1) | يُستخدَم لاحقًا في كل موديول يحتاج تقييد صلاحيات |
| 1.7 | `middlewares/branchScope.ts` | راجع Architecture.md §4.2 | **حرج جدًا** — يجب بناؤه واختباره بعناية قبل أي موديول عملياتي، لأن كل الموديولات التالية تعتمد عليه |
| 1.8 | Refresh Token عبر HttpOnly Cookie (`cookie-parser`) | UC-02 | |

### 3.3 اختبارات إلزامية قبل الانتقال للمرحلة التالية

| الاختبار | النوع | يغطي |
|---|---|---|
| تسجيل دخول ببيانات صحيحة → 200 + توكنين | Integration | UC-01 Main Flow |
| تسجيل دخول بكلمة مرور خاطئة → 401 برسالة عامة | Integration | UC-01 E1 |
| طلب محمي بدون توكن → 401 | Integration | Middleware 1.5 |
| طلب محمي بتوكن لدور غير مصرَّح → 403 | Integration | Middleware 1.6 |
| **اختبار عزل الفروع: مستخدم من فرع A يحاول قراءة بيانات فرع B** | Integration | Middleware 1.7 — **هذا الاختبار تحديدًا يجب ألا يمر أبدًا حتى النهاية دون وجوده**، لأنه يحمي أهم خاصية في النظام (Multi-Branch Isolation) |

> **قرار Go/No-Go:** لا يُسمح بالانتقال للمرحلة 2 قبل نجاح اختبار عزل الفروع أعلاه بشكل قاطع. أي ثغرة هنا تنتقل تلقائيًا لكل موديول لاحق.

---

## 4. المرحلة 2: الفروع والمستخدمون (Branches & Users — UC-03 → UC-06)

| # | المهمة | مرجع UC |
|---|---|---|
| 2.1 | `modules/branches/*` (CRUD كامل) | UC-03, UC-04, UC-05 |
| 2.2 | فرض `authorize(['SUPER_ADMIN'])` على كل Endpoints الفروع عدا `GET /branches/:id/summary` (متاح لـ Branch Manager أيضًا) | UC-04 |
| 2.3 | منطق UC-05 (تعطيل فرع): فحص وجود طلبات نشطة قبل التعطيل، إرجاع `requiresConfirmation: true` بدل رفض مباشر | UC-05 E1 |
| 2.4 | تحديث `modules/auth/service.ts::register()` ليمنع Branch Manager من إنشاء أدوار أعلى منه | UC-06 E1 |

### معيار إنهاء المرحلة
- [ ] Super Admin يستطيع إنشاء فرع، ثم إنشاء Branch Manager تابع له، ثم تسجيل دخول ذلك المدير بنجاح
- [ ] Branch Manager يفشل في الوصول لـ `POST /branches` بـ `403`

---

## 5. المرحلة 3: المخزون والقائمة (Inventory & Menu — UC-07, UC-08, UC-18, UC-19)

> **ملاحظة على الترتيب:** يُبنى `Inventory` قبل `Menu` رغم أن القائمة تظهر أولًا للمستخدم، لأن `MenuItem` يعتمد بنيويًا على `InventoryItem` (عبر `MenuItemIngredient`) وليس العكس.

| # | المهمة | مرجع UC |
|---|---|---|
| 3.1 | `modules/inventory/*` (CRUD) | UC-18, UC-19 |
| 3.2 | `modules/menu/*` — يشمل التحقق من أن كل `inventoryItemId` مُرسَل ينتمي لنفس `branchId` (فحص صريح في الـ Service، لا يكفي الاعتماد على `branchScope` وحده لأنه Foreign Key عبر جدول آخر) | UC-07, UC-08 |
| 3.3 | تطبيق **Soft Delete المنطقي** لصنف القائمة (`isAvailable: false` بدل `DELETE` فعلي عند وجود طلبات مرتبطة) | UC-08 E1 |
| 3.4 | Endpoint عام `GET /menu/public/:qrToken` (بدون Auth، لكن **يمر عبر نفس Rate Limiter المخصص للعام**) | يُبنى لاحقًا فعليًا في المرحلة 5 (يعتمد على `qrToken` من موديول Tables)، يُذكر هنا للتنبيه على الاعتمادية فقط |

### معيار إنهاء المرحلة
- [ ] إنشاء عنصر مخزون، ثم إنشاء صنف قائمة يستهلكه بكمية محددة، والتحقق من نجاح الربط
- [ ] محاولة ربط صنف قائمة بعنصر مخزون من فرع آخر → فشل بـ `400`

---

## 6. المرحلة 4: الطاولات وQR (Tables & QR — UC-09 → UC-11)

| # | المهمة | مرجع UC |
|---|---|---|
| 4.1 | `modules/tables/*` (CRUD) مع توليد `qrToken` تلقائي عبر Prisma `@default(uuid())` | UC-09 |
| 4.2 | `utils/qrGenerator.ts` + Endpoint `GET /tables/:id/qrcode` | UC-10 |
| 4.3 | منطق UC-11: منع تحويل طاولة لـ `AVAILABLE` إذا كان لها طلب نشط غير `PAID`/`CANCELLED` | UC-11 E1 |
| 4.4 | الآن يمكن استكمال المهمة 3.4 المؤجَّلة: ربط `qrToken` بالفرع الصحيح عبر Join مع `Table` | UC-24 (تمهيدًا) |

### معيار إنهاء المرحلة
- [ ] إنشاء طاولة يولّد `qrToken` فريدًا وصورة QR صالحة تفتح رابطًا صحيحًا
- [ ] `GET /menu/public/:qrToken` يُرجع قائمة الفرع الصحيح المرتبط بتلك الطاولة تحديدًا

---

## 7. المرحلة 5: الطلبات — النواة الحرجة (Orders — UC-14 → UC-17)

> هذه المرحلة الأكثر أهمية معماريًا في المشروع بأكمله. راجع Architecture.md §5 قبل البدء.

### 7.1 ترتيب فرعي داخل المرحلة (حرج جدًا)

```
1. isValidTransition() — دالة آلة الحالة، تُكتب وتُختبر بمعزل تام أولًا (Pure Function،
   لا اعتماد على DB، اختبارها Unit Test بسيط بلا Mock)
2. checkStockAvailability() — دالة تحقق منفصلة قابلة لإعادة الاستخدام (تُستدعى من
   createOrder وأيضًا من addItemsToOrder لاحقًا في UC-15)
3. createOrder() — يجمع كل ما سبق داخل $transaction واحدة
4. updateOrderStatus() — يستخدم isValidTransition()
5. cancelOrder() — يتضمن منطق استرجاع المخزون (Compensating Transaction)
```

| # | المهمة | مرجع UC | ملاحظة |
|---|---|---|---|
| 5.1 | `isValidTransition(current, next): boolean` + اختبارات لكل مسار ممكن ومستحيل | UC-16 | يُكتب أولًا ومنفصلًا (راجع الترتيب الفرعي أعلاه) |
| 5.2 | `createOrder()` كاملة داخل `$transaction` (الكود الفعلي موثَّق في PRD §8.1) | UC-14 | **يجب** اختبار Concurrency فعليًا: تشغيل طلبين متزامنين حقيقيين (ليس Mock) لنفس المخزون المحدود، والتحقق أن واحدًا فقط ينجح |
| 5.3 | `addItemsToOrder()` — إعادة استخدام منطق فحص/خصم المخزون من 5.2 كدالة مشتركة | UC-15 | تفادي تكرار الكود بين `createOrder` و`addItemsToOrder` |
| 5.4 | `updateOrderStatus()` + بث `order:statusUpdated` (Socket.io يُدمَج فعليًا في المرحلة 7، لكن نقطة الاستدعاء تُجهَّز هنا كـ placeholder) | UC-16 | |
| 5.5 | `cancelOrder()` مع Compensating Transaction لاسترجاع المخزون | UC-17 | **قرار عمل معلَّق من UseCases.md — يجب تأكيده مع صاحب المشروع قبل هذه المهمة تحديدًا**، لأنه يمس دقة السجلات المحاسبية |

### 7.2 اختبارات إلزامية (الأهم في المشروع بأكمله)

| الاختبار | لماذا حرج |
|---|---|
| طلبان متزامنان فعليان (`Promise.all`) لنفس عنصر مخزون بكمية تكفي واحدًا فقط | يثبت أن Prisma `$transaction` + Row Locking يحلّان Race Condition فعليًا وليس نظريًا فقط |
| فشل الخصم في منتصف حلقة عناصر متعددة → التحقق من Rollback الكامل (لا مخزون منقوص جزئيًا) | يثبت الـ Atomicity |
| كل انتقال حالة غير قانوني في `isValidTransition` (مصفوفة شاملة لكل التركيبات الممكنة) | يمنع أي Regression مستقبلي عند إضافة حالة جديدة |

---

## 8. المرحلة 6: الحجوزات (Reservations — UC-12, UC-13)

| # | المهمة | مرجع UC |
|---|---|---|
| 6.1 | `checkReservationConflict()` (الكود موثَّق في PRD §8.2) | UC-12 |
| 6.2 | `modules/reservations/*` الكاملة | UC-12, UC-13 |

### معيار إنهاء المرحلة
- [ ] حجزان على نفس الطاولة بفارق 30 دقيقة (أقل من نافذة 120 دقيقة) → الثاني يُرفض بـ `409`
- [ ] حجزان على نفس الطاولة بفارق 3 ساعات → كلاهما ينجح

---

## 9. المرحلة 7: طبقة Socket.io (Real-Time — UC-25, UC-26)

> يُبنى بعد اكتمال Orders وInventory (لا قبلهما) لأن الأحداث تُبَث من داخل الـ Services المكتملة فعليًا، لا العكس.

| # | المهمة | مرجع UC |
|---|---|---|
| 7.1 | `sockets/events.types.ts` (Typed Events، الكود في PRD §9.1) | — |
| 7.2 | `sockets/index.ts` + منطق الانضمام للـ Rooms حسب `role`/`branchId` من الـ JWT | — |
| 7.3 | ربط `io.emit()` الفعلي داخل نهاية `createOrder()` (UC-14) و`updateOrderStatus()` (UC-16) | UC-25, UC-26 |
| 7.4 | ربط `inventory:lowStock` داخل نهاية عملية الخصم في `createOrder()` | UC-20 |
| 7.5 | Cron Job (`node-cron`) للفحص الدوري الشامل | UC-27 |

### معيار إنهاء المرحلة
- [ ] عميل Socket.io تجريبي (Test Client) متصل بغرفة `branch:X:kitchen` يستقبل حدث `order:new` خلال أقل من 200ms من نجاح `POST /orders`
- [ ] عميل متصل بغرفة فرع مختلف **لا يستقبل** نفس الحدث إطلاقًا (اختبار العزل)

---

## 10. المرحلة 8: التقارير (Reports — UC-21 → UC-23)

| # | المهمة | مرجع UC |
|---|---|---|
| 8.1 | `GET /reports/daily-sales` (Prisma `aggregate` مع `_sum`) | UC-21 |
| 8.2 | `GET /reports/top-items` (Prisma `groupBy`) | UC-22 |
| 8.3 | `GET /reports/branches-comparison` (Super Admin فقط) | UC-23 |
| 8.4 | `GET /reports/stock-alerts` | UC-20 (استعلام، لا بث) |

---

## 11. المرحلة 9: التوثيق والاختبار الشامل والنشر

| # | المهمة |
|---|---|
| 9.1 | Swagger/OpenAPI لكل Endpoint (يدويًا عبر `swagger-jsdoc` أو تلقائيًا من Zod عبر `zod-to-openapi`) |
| 9.2 | مراجعة تغطية الاختبارات (`--coverage`) والتأكد من ≥ 75% على موديولات Orders/Inventory تحديدًا (وليس المتوسط العام فقط) |
| 9.3 | `Dockerfile` متعدد المراحل (الكود في Architecture.md §9.2) |
| 9.4 | إعداد CI (GitHub Actions مثلًا): `lint → type-check → test → build` على كل Pull Request |
| 9.5 | تفعيل `@socket.io/redis-adapter` (جاهزية التوسع، راجع Architecture.md §7.1) — لا يُفعَّل إلا عند الحاجة الفعلية لأكثر من Instance |

---

## 12. جدول ملخص التسلسل الزمني (Summary Timeline)

| المرحلة | الموديول | مدة تقديرية | Blocking (يمنع البدء في) |
|---|---|---|---|
| 0 | التأسيس | 2-3 أيام | كل شيء |
| 1 | Auth & Access | 2-3 أيام | كل الموديولات العملياتية |
| 2 | Branches & Users | 1-2 يوم | Inventory, Menu, Tables |
| 3 | Inventory & Menu | 3-4 أيام | Orders |
| 4 | Tables & QR | 2 أيام | Orders, Reservations |
| 5 | **Orders (النواة الحرجة)** | 4-5 أيام | Socket.io, Reports |
| 6 | Reservations | 1-2 يوم | — |
| 7 | Socket.io | 2-3 أيام | — |
| 8 | Reports | 2 أيام | — |
| 9 | التوثيق والنشر | 3-4 أيام | الإطلاق |

**الإجمالي التقديري: ~22-28 يوم عمل** (بافتراض مطوّر واحد بدوام كامل؛ يمكن تقليصه بتوازي المراحل 6 و8 مع 7 لأنها لا تعتمد على بعضها مباشرة).

---

*نهاية خطة الباك اند — v1.0. كل مرحلة مرتبطة بمرجع UC صريح من `UseCases.md` لضمان عدم البدء في أي تنفيذ دون متطلب موثَّق مسبقًا.*
