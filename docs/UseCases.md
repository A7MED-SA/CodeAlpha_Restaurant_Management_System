# Use Cases Document
## نظام إدارة مطعم (Restaurant Management System) — Multi-Branch Edition

| البند | التفاصيل |
|---|---|
| المستند المرجعي | Restaurant_Management_System_PRD.md (v4.0), Architecture.md (v1.0) |
| الإصدار | v1.0 |
| التاريخ | 2026-07-04 |
| الصيغة | Actor / Preconditions / Main Flow / Alternate Flows / Exception Flows / Postconditions |
| الغرض | مرجع مباشر لكتابة اختبارات القبول (Acceptance Tests) واختبارات التكامل (Integration Tests) |

---

## 1. الفاعلون (Actors)

| الفاعل | النوع | الوصف |
|---|---|---|
| **Super Admin** | إنساني، Authenticated | يدير كل الفروع والمستخدمين والإعدادات العامة |
| **Branch Manager** | إنساني، Authenticated | يدير فرعًا واحدًا بالكامل |
| **Waiter/Staff** | إنساني، Authenticated | ينشئ ويحدّث الطلبات، يدير الحجوزات |
| **Kitchen Staff** | إنساني، Authenticated | يستقبل الطلبات ويحدّث حالة التحضير |
| **Customer** | إنساني، Anonymous | يعرض القائمة عبر QR فقط |
| **System (Cron Scheduler)** | غير إنساني | ينفّذ فحوصات دورية (تنبيهات المخزون) |
| **System (Socket.io Emitter)** | غير إنساني | يبث الأحداث اللحظية بعد كل عملية كتابة ذات صلة |

---

## 2. مصفوفة الفاعل × حالة الاستخدام (Actor–Use Case Matrix)

| # | حالة الاستخدام | Super Admin | Branch Manager | Waiter | Kitchen | Customer | System |
|---|---|:---:|:---:|:---:|:---:|:---:|:---:|
| UC-01 | تسجيل الدخول | ✅ | ✅ | ✅ | ✅ | | |
| UC-02 | تجديد التوكن | ✅ | ✅ | ✅ | ✅ | | |
| UC-03 | إنشاء فرع جديد | ✅ | | | | | |
| UC-04 | تعديل بيانات فرع | ✅ | | | | | |
| UC-05 | تعطيل/تفعيل فرع | ✅ | | | | | |
| UC-06 | إضافة موظف جديد | ✅ | ✅(محدود) | | | | |
| UC-07 | إضافة صنف للقائمة | ✅ | ✅ | | | | |
| UC-08 | تعديل/حذف صنف من القائمة | ✅ | ✅ | | | | |
| UC-09 | إضافة طاولة جديدة (+ توليد QR) | ✅ | ✅ | | | | |
| UC-10 | طباعة/تحميل QR لطاولة | ✅ | ✅ | ✅ | | | |
| UC-11 | تحديث حالة طاولة يدويًا | ✅ | ✅ | ✅ | | | |
| UC-12 | إنشاء حجز | ✅ | ✅ | ✅ | | | |
| UC-13 | إلغاء حجز | ✅ | ✅ | ✅ | | | |
| UC-14 | إنشاء طلب جديد | ✅ | ✅ | ✅ | | | |
| UC-15 | إضافة أصناف لطلب مفتوح | ✅ | ✅ | ✅ | | | |
| UC-16 | تحديث حالة الطلب (تحضير→جاهز) | ✅ | ✅ | | ✅ | | |
| UC-17 | إلغاء طلب (Override بعد بدء التحضير) | ✅ | ✅ | | | | |
| UC-18 | إضافة عنصر مخزون جديد | ✅ | ✅ | | | | |
| UC-19 | إعادة تخزين (Restock) | ✅ | ✅ | | | | |
| UC-20 | استقبال تنبيه نقص المخزون | ✅ | ✅ | | | | ✅ (مُصدِر) |
| UC-21 | عرض تقرير المبيعات اليومية | ✅ | ✅ | | | | |
| UC-22 | عرض أكثر الأصناف مبيعًا | ✅ | ✅ | | | | |
| UC-23 | مقارنة أداء الفروع | ✅ | | | | | |
| UC-24 | عرض القائمة عبر QR | | | | | ✅ | |
| UC-25 | استقبال طلب جديد لحظيًا (المطبخ) | | | | ✅ | | ✅ (مُصدِر) |
| UC-26 | استقبال تحديث حالة الطلب لحظيًا (الويتر) | | ✅ | ✅ | | | ✅ (مُصدِر) |
| UC-27 | الفحص الدوري لتنبيهات المخزون (Cron) | | | | | | ✅ |

---

## 3. حالات استخدام المصادقة والصلاحيات (Auth & Access Module)

### UC-01: تسجيل الدخول
| البند | التفصيل |
|---|---|
| **Actor** | أي مستخدم موظف (Super Admin, Branch Manager, Waiter, Kitchen) |
| **Precondition** | يملك حسابًا نشطًا في النظام |
| **Trigger** | إدخال Email + Password في شاشة تسجيل الدخول |
| **Main Flow** | 1. `POST /auth/login { email, password }` → 2. الـ Backend يقارن `bcrypt.compare()` → 3. عند النجاح، إصدار Access Token (15 دقيقة) + Refresh Token (7 أيام، HttpOnly Cookie) → 4. الفرونت يخزّن الـ Access Token في الذاكرة (ليس LocalStorage) ويحفظ `role` و`branchId` من الـ Payload المفكوك |
| **Exception Flow (E1)** | كلمة مرور أو Email خاطئ → `401 Unauthorized`، رسالة عامة غير محدِّدة (لا يُذكر أيهما خاطئ، لمنع Account Enumeration) |
| **Exception Flow (E2)** | الحساب معطَّل (`isActive: false` — مرتبط بفرع مُعطَّل) → `403 Forbidden` |
| **Postcondition** | جلسة نشطة، توجيه المستخدم لصفحته الافتراضية حسب `role` (راجع Architecture.md قسم 8) |

### UC-02: تجديد التوكن (Silent Refresh)
| البند | التفصيل |
|---|---|
| **Actor** | مستخدم موظف مسجّل دخول مسبقًا |
| **Precondition** | Refresh Token صالح وغير منتهٍ |
| **Main Flow** | 1. Access Token ينتهي (401 من أي Endpoint) → 2. Interceptor في `apiClient.ts` يستدعي تلقائيًا `POST /auth/refresh` → 3. عند النجاح: توكن جديد، إعادة إرسال الطلب الأصلي تلقائيًا (Retry) |
| **Exception Flow (E1)** | Refresh Token منتهٍ أيضًا → تسجيل خروج إجباري وتوجيه لـ `/login` |
| **Postcondition** | استمرارية الجلسة دون تدخل يدوي من المستخدم |

---

## 4. حالات استخدام إدارة الفروع (Branch Management Module)

### UC-03: إنشاء فرع جديد
| البند | التفصيل |
|---|---|
| **Actor** | Super Admin فقط |
| **Precondition** | لا يوجد فرع بنفس البيانات الأساسية (اسم + عنوان مطابقان تمامًا يُعتبر تكرارًا مشكوكًا فيه، لكن غير مانع تقنيًا) |
| **Main Flow** | 1. إدخال `name`, `address`, `phone` → 2. `POST /branches` → 3. إنشاء سجل `Branch` بحالة `isActive: true` |
| **Postcondition** | فرع جديد جاهز لإضافة مستخدمين وطاولات وقائمة طعام خاصة به |

### UC-04: تعديل بيانات فرع
| البند | التفصيل |
|---|---|
| **Actor** | Super Admin فقط |
| **Main Flow** | `PUT /branches/:id` بتحديث `name`/`address`/`phone` |
| **Exception Flow (E1)** | `id` غير موجود → `404 Not Found` |
| **Postcondition** | بيانات الفرع محدَّثة، لا تأثير على الطلبات أو الحجوزات القائمة |

### UC-05: تعطيل/تفعيل فرع
| البند | التفصيل |
|---|---|
| **Actor** | Super Admin فقط |
| **Precondition** | الفرع موجود |
| **Main Flow** | `PUT /branches/:id` مع `isActive: false` → كل مستخدمي هذا الفرع يُمنعون من تسجيل الدخول فورًا (راجع UC-01 / E2) |
| **Exception Flow (E1)** | محاولة تعطيل فرع لديه طلبات بحالة `PENDING`/`PREPARING` نشطة → تحذير (Warning) يتطلب تأكيدًا إضافيًا قبل المتابعة، وليس رفضًا صارمًا (قرار عمل: قد يكون التعطيل مقصودًا لإغلاق فرع فورًا) |
| **Postcondition** | الفرع غير نشط؛ بياناته التاريخية (تقارير سابقة) تظل متاحة للـ Super Admin للرجوع إليها |

### UC-06: إضافة موظف جديد
| البند | التفصيل |
|---|---|
| **Actor** | Super Admin (أي دور)، Branch Manager (فقط أدوار Waiter/Kitchen ضمن فرعه) |
| **Precondition** | Email غير مستخدَم من قبل (`@unique` على مستوى DB) |
| **Main Flow** | 1. `POST /auth/register { name, email, password, role, branchId }` → 2. تشفير `password` عبر bcrypt → 3. إنشاء سجل `User` |
| **Exception Flow (E1)** | Branch Manager يحاول إنشاء مستخدم بدور `SUPER_ADMIN` أو `BRANCH_MANAGER` → `403 Forbidden` (يُفرض على مستوى Service، ليس فقط الفرونت) |
| **Exception Flow (E2)** | Email مكرر → `409 Conflict` |
| **Postcondition** | حساب جديد نشط، قادر على تسجيل الدخول فورًا |

---

## 5. حالات استخدام إدارة القائمة (Menu Management Module)

### UC-07: إضافة صنف للقائمة
| البند | التفصيل |
|---|---|
| **Actor** | Branch Manager, Super Admin |
| **Precondition** | عناصر المخزون المكوِّنة للصنف (Ingredients) موجودة بالفعل في `InventoryItem` |
| **Main Flow** | 1. إدخال `name`, `price`, `category`, `ingredients: [{inventoryItemId, quantityUsed}]` → 2. `POST /menu` → 3. إنشاء `MenuItem` + سجلات `MenuItemIngredient` المرتبطة |
| **Alternate Flow (A1)** | صنف بلا مكوّنات مرتبطة (مثال: مشروب معبّأ يُحتسَب كوحدة واحدة من عنصر مخزون واحد) — يُسمح بمكوّن واحد فقط بكمية 1 |
| **Exception Flow (E1)** | الإشارة إلى `inventoryItemId` من فرع مختلف عن فرع الصنف → `400 Bad Request` (يُفرض عبر Service Layer، فحص تطابق `branchId`) |
| **Postcondition** | صنف جديد متاح (`isAvailable: true` افتراضيًا) وقابل للظهور في `Customer Menu App` فورًا |

### UC-08: تعديل/حذف صنف من القائمة
| البند | التفصيل |
|---|---|
| **Actor** | Branch Manager, Super Admin |
| **Main Flow (تعديل)** | `PUT /menu/:id` — يشمل إمكانية تبديل `isAvailable` لإخفاء الصنف مؤقتًا دون حذفه |
| **Main Flow (حذف)** | `DELETE /menu/:id` |
| **Exception Flow (E1)** | محاولة حذف صنف مرتبط بطلبات تاريخية (`OrderItem` سابقة) → **Soft Delete منطقي**: لا يُحذف السجل فعليًا، بل يُحوَّل `isAvailable: false` بشكل دائم ويُستبعَد من القوائم النشطة — هذا يحافظ على سلامة السجل التاريخي للتقارير (Referential Integrity) |
| **Postcondition** | الصنف لم يعد يظهر لا في Admin Panel كخيار نشط ولا في Customer Menu App |

---

## 6. حالات استخدام الطاولات والـ QR (Tables & QR Module)

### UC-09: إضافة طاولة جديدة (+ توليد QR تلقائي)
| البند | التفصيل |
|---|---|
| **Actor** | Branch Manager, Super Admin |
| **Precondition** | رقم الطاولة (`tableNumber`) غير مستخدَم داخل نفس الفرع (`@@unique([branchId, tableNumber])`) |
| **Main Flow** | 1. `POST /tables { tableNumber, capacity }` → 2. Prisma يولّد `qrToken` (UUID) تلقائيًا → 3. Service يستدعي `generateTableQR()` ويخزّن `qrCodeUrl` |
| **Exception Flow (E1)** | رقم طاولة مكرر لنفس الفرع → `409 Conflict` |
| **Postcondition** | طاولة جديدة بحالة `AVAILABLE`، QR جاهز للطباعة |

### UC-10: طباعة/تحميل QR لطاولة
| البند | التفصيل |
|---|---|
| **Actor** | Branch Manager, Super Admin, Waiter (للطباعة فقط، لا التعديل) |
| **Main Flow** | `GET /tables/:id/qrcode` → إرجاع صورة PNG قابلة للطباعة مباشرة |
| **Postcondition** | لا تغيير في البيانات — عملية قراءة بحتة |

### UC-11: تحديث حالة طاولة يدويًا
| البند | التفصيل |
|---|---|
| **Actor** | Branch Manager, Super Admin, Waiter |
| **Precondition** | الطاولة موجودة ضمن نفس الفرع |
| **Main Flow** | `PUT /tables/:id/status { status }` — مثال: تحرير طاولة يدويًا بعد دفع العميل نقدًا خارج تدفق `PAID` الاعتيادي |
| **Exception Flow (E1)** | محاولة تحويل طاولة لـ `AVAILABLE` بينما يوجد طلب مرتبط بها بحالة غير `PAID`/`CANCELLED` → رفض `409 Conflict` (منع تعارض منطقي بين حالة الطاولة وحالة الطلب) |
| **Postcondition** | حالة الطاولة محدَّثة، بث `table:statusChanged` لغرفة الفرع |

---

## 7. حالات استخدام الحجوزات (Reservations Module)

### UC-12: إنشاء حجز
*(مطابق لـ UC-04 في نسخة الـ PRD السابقة — مُعاد ترقيمه هنا ليتوافق مع الترقيم الموحّد لهذا المستند)*

| البند | التفصيل |
|---|---|
| **Actor** | Waiter/Staff, Branch Manager, Super Admin |
| **Precondition** | الطاولة موجودة ضمن نفس الفرع |
| **Main Flow** | 1. إدخال بيانات العميل والتاريخ/الوقت → 2. `POST /reservations` → 3. تشغيل `checkReservationConflict()` (نافذة 120 دقيقة افتراضيًا) → 4. عند عدم التعارض، إنشاء حجز بحالة `CONFIRMED` |
| **Exception Flow (E1)** | تعارض زمني مع حجز آخر على نفس الطاولة → `409 Conflict` |
| **Exception Flow (E2)** | تاريخ الحجز في الماضي → رفض عبر Zod (`refine(d => d > new Date())`) قبل الوصول للـ Service أصلًا |
| **Postcondition** | حجز جديد مسجَّل |

### UC-13: إلغاء حجز
| البند | التفصيل |
|---|---|
| **Actor** | Waiter/Staff, Branch Manager, Super Admin |
| **Precondition** | الحجز موجود وبحالة `CONFIRMED` |
| **Main Flow** | `PUT /reservations/:id/cancel` → تحويل الحالة إلى `CANCELLED` |
| **Exception Flow (E1)** | محاولة إلغاء حجز بحالة `COMPLETED` بالفعل → `422 Unprocessable Entity` (لا رجوع للخلف في الحالة) |
| **Postcondition** | الطاولة تصبح متاحة للحجز مجددًا في نفس الفترة الزمنية |

---

## 8. حالات استخدام الطلبات (Orders Module)

### UC-14: إنشاء طلب جديد
*(الأكثر أهمية معماريًا — راجع Architecture.md قسم 5 للتفاصيل الكاملة حول الـ Transaction)*

| البند | التفصيل |
|---|---|
| **Actor** | Waiter/Staff, Branch Manager, Super Admin |
| **Precondition** | الطاولة بحالة `AVAILABLE` أو `OCCUPIED` (لإضافة طلب ثانٍ لنفس الجلسة) |
| **Main Flow** | 1. اختيار طاولة وأصناف → 2. `POST /orders` → 3. `Prisma.$transaction`: فحص التوفر → خصم المخزون → إنشاء الطلب → تحديث الطاولة → 4. بث `order:new` لغرفة `branch:{id}:kitchen` |
| **Alternate Flow (A1)** | أحد الأصناف `isAvailable: false` → رفض الطلب **بالكامل** قبل أي خصم (Fail-Fast) |
| **Exception Flow (E1)** | مخزون غير كافٍ لأي مكوّن → `409 Insufficient stock`، Rollback كامل، لا طلب جزئي |
| **Postcondition** | طلب `PENDING`، مخزون محدَّث، طاولة `OCCUPIED`، إشعار وصل للمطبخ |

### UC-15: إضافة أصناف لطلب مفتوح
| البند | التفصيل |
|---|---|
| **Actor** | Waiter/Staff, Branch Manager |
| **Precondition** | الطلب موجود وبحالة `PENDING` أو `PREPARING` (لم يُقدَّم بعد بالكامل) |
| **Main Flow** | `PUT /orders/:id/items` بإضافة عناصر جديدة → نفس منطق فحص/خصم المخزون في UC-14 يُعاد تطبيقه على العناصر الجديدة فقط ضمن Transaction منفصلة |
| **Exception Flow (E1)** | الطلب بحالة `SERVED` أو `PAID` أو `CANCELLED` → رفض `422` (لا يمكن تعديل طلب مكتمل أو ملغى) |
| **Postcondition** | `totalAmount` مُعاد حسابه، المطبخ يستقبل تحديثًا لنفس الـ Ticket (وليس Ticket جديدًا منفصلًا) |

### UC-16: تحديث حالة الطلب من المطبخ
*(مطابق لـ UC-02 في نسخة الـ PRD السابقة)*

| البند | التفصيل |
|---|---|
| **Actor** | Kitchen Staff (الانتقالات التشغيلية)، Branch Manager (Override) |
| **Main Flow** | `PUT /orders/:id/status` عبر `isValidTransition()` |
| **Exception Flow (E1)** | تخطي مراحل (مثال `PENDING → SERVED` مباشرة) → `422` |
| **Postcondition** | حالة محدَّثة، بث `order:statusUpdated` لغرفتي الويترز والمطبخ |

### UC-17: إلغاء طلب (بعد بدء التحضير)
| البند | التفصيل |
|---|---|
| **Actor** | Branch Manager, Super Admin (فقط — الويتر لا يملك هذه الصلاحية بعد `PREPARING`) |
| **Precondition** | الطلب بحالة `PREPARING` أو أعلى (الإلغاء قبل `PREPARING` متاح للويتر أيضًا كحالة عادية ضمن State Machine) |
| **Main Flow** | `DELETE /orders/:id` أو `PUT /orders/:id/status {status: CANCELLED}` مع صلاحية Override خاصة بالـ Manager |
| **Exception Flow (E1)** | محاولة Waiter تنفيذ هذا الإلغاء → `403 Forbidden` على مستوى Backend، رغم أن الزر قد يكون مخفيًا في الفرونت أصلًا |
| **Postcondition** | **قرار عمل حرج:** هل تُعاد كمية المخزون المخصومة إلى `InventoryItem`؟ نعم — إلغاء الطلب بعد `PREPARING` يُشغّل عملية "استرجاع مخزون" (Compensating Transaction) تعيد الكميات التي خُصمت، لتفادي "تسرّب" المخزون المحاسبي بسبب طلبات أُلغيت بعد بدء تحضيرها فعليًا (يُفترض هنا أن الطعام لم يُحضَّر فعليًا بعد أو أن الهالك يُدار يدويًا خارج النظام — نقطة تحتاج قرار عمل صريح من صاحب المشروع قبل التنفيذ) |

---

## 9. حالات استخدام المخزون (Inventory Module)

### UC-18: إضافة عنصر مخزون جديد
| البند | التفصيل |
|---|---|
| **Actor** | Branch Manager, Super Admin |
| **Main Flow** | `POST /inventory { itemName, unit, quantityInStock, reorderThreshold, supplier }` |
| **Postcondition** | عنصر جديد جاهز للربط بأصناف القائمة (UC-07) |

### UC-19: إعادة تخزين (Restock)
| البند | التفصيل |
|---|---|
| **Actor** | Branch Manager, Super Admin |
| **Precondition** | العنصر موجود |
| **Main Flow** | `PUT /inventory/:id` بزيادة `quantityInStock` (`increment`) وتحديث `lastRestockedAt` |
| **Postcondition** | إذا كانت الكمية الجديدة ≥ `reorderThreshold`، تُزال حالة التنبيه المرتبطة (إن وُجدت) تلقائيًا |

### UC-20: استقبال تنبيه نقص المخزون
*(مطابق لـ UC-05 في نسخة الـ PRD السابقة)*

| البند | التفصيل |
|---|---|
| **Actor** | النظام (مُصدِر) → Branch Manager (مستقبِل) |
| **Main Flow** | 1. عقب خصم مخزون (UC-14) → 2. فحص `quantityInStock < reorderThreshold` → 3. بث `inventory:lowStock` لغرفة `branch:{id}:admin` |
| **Postcondition** | Manager يستقبل Toast فوري، السجل متاح عبر `GET /reports/stock-alerts` |

---

## 10. حالات استخدام التقارير (Reports Module)

### UC-21: عرض تقرير المبيعات اليومية
*(مطابق لـ UC-06 في نسخة الـ PRD السابقة)*

| البند | التفصيل |
|---|---|
| **Actor** | Branch Manager, Super Admin |
| **Main Flow** | `GET /reports/daily-sales?branchId=&date=` → Aggregation Query تجمع `SUM(totalAmount)` لكل الطلبات بحالة `PAID` في التاريخ المحدَّد |
| **Alternate Flow (A1)** | لا بيانات لليوم المطلوب → عرض حالة "لا توجد بيانات" |
| **Postcondition** | Read-Only بالكامل |

### UC-22: عرض أكثر الأصناف مبيعًا
| البند | التفصيل |
|---|---|
| **Actor** | Branch Manager, Super Admin |
| **Main Flow** | `GET /reports/top-items?branchId=&range=` → `GROUP BY menuItemId` مع `ORDER BY SUM(quantity) DESC` |
| **Postcondition** | Read-Only، يُستخدَم لدعم قرارات تسعير/تسويق مستقبلية (خارج نطاق النظام الحالي) |

### UC-23: مقارنة أداء الفروع
*(مطابق لـ UC-07 في نسخة الـ PRD السابقة)*

| البند | التفصيل |
|---|---|
| **Actor** | Super Admin فقط |
| **Main Flow** | `GET /reports/branches-comparison` |
| **Exception Flow (E1)** | Branch Manager يحاول الوصول مباشرة → `403 Forbidden` |
| **Postcondition** | Read-Only |

---

## 11. حالات استخدام العميل (Customer-Facing Module)

### UC-24: عرض القائمة عبر QR
*(مطابق لـ UC-03 في نسخة الـ PRD السابقة)*

| البند | التفصيل |
|---|---|
| **Actor** | Customer (Anonymous) |
| **Precondition** | `qrToken` صالح وطاولته غير محذوفة |
| **Main Flow** | مسح QR → فتح `/menu/:qrToken` → `GET /menu/public/:qrToken` → عرض القائمة مصنّفة |
| **Exception Flow (E1)** | `qrToken` غير موجود → `NotFound.tsx` |
| **Postcondition** | Read-Only بالكامل، بلا أي أثر في قاعدة البيانات |

---

## 12. حالات استخدام النظام الآلية (System-Triggered Use Cases)

### UC-25: استقبال طلب جديد لحظيًا (المطبخ)
| البند | التفصيل |
|---|---|
| **Actor** | System (مُصدِر) → Kitchen Staff (مستقبِل) |
| **Trigger** | نجاح UC-14 |
| **Main Flow** | `io.to('branch:{id}:kitchen').emit('order:new', payload)` → `KitchenTicketList.tsx` يضيف Ticket فورًا |
| **Exception Flow (E1)** | انقطاع اتصال Socket.io وقت البث → الجهاز يعتمد على `refetchInterval` الاحتياطي في React Query (راجع Architecture.md قسم 7.3) |
| **Postcondition** | لا حالة دائمة تتغيّر — هذا حدث إشعاري بحت، البيانات الفعلية موجودة أصلًا في DB منذ UC-14 |

### UC-26: استقبال تحديث حالة الطلب لحظيًا (الويتر)
| البند | التفصيل |
|---|---|
| **Actor** | System (مُصدِر) → Waiter (مستقبِل) |
| **Trigger** | نجاح UC-16 |
| **Main Flow** | `io.to('branch:{id}:waiters').emit('order:statusUpdated', payload)` → `queryClient.invalidateQueries()` في `useOrdersSocket` |
| **Postcondition** | واجهة `OrdersBoard.tsx` متزامنة لحظيًا دون تدخل يدوي |

### UC-27: الفحص الدوري لتنبيهات المخزون (Cron)
| البند | التفصيل |
|---|---|
| **Actor** | System (Cron Scheduler، `node-cron`) |
| **Trigger** | مؤقَّت (كل ساعة) |
| **Main Flow** | فحص شامل لكل `InventoryItem` عبر كل الفروع → أي عنصر `quantityInStock < reorderThreshold` يُضاف لتقرير `stock-alerts` المجمَّع |
| **السبب المعماري لوجود هذا الفحص إلى جانب الفحص اللحظي (UC-20)** | UC-20 يلتقط فقط النقص الناتج عن عملية طلب. أي تعديل يدوي مباشر على المخزون (مثال: تسجيل تلف/فقد يدويًا عبر UC-19 بقيمة سالبة، أو خطأ إدخال أولي) لن يُطلق حدث Socket.io لحظي، فهذا الفحص الدوري يضمن عدم إفلات أي حالة نقص من الرصد |
| **Postcondition** | تقرير `stock-alerts` محدَّث ومتاح لكل الفروع النشطة |

---

## 13. مصفوفة تتبّع المتطلبات (Traceability Matrix — مرجع سريع)

| حالة الاستخدام | القسم المرتبط في PRD | القسم المرتبط في Architecture |
|---|---|---|
| UC-01, UC-02 | القسم 4.1 (Auth Stack) | القسم 6.1 (Authentication Flow) |
| UC-03 → UC-06 | القسم 2, 7.2 (Branches API) | القسم 4.2 (Multi-Branch Isolation) |
| UC-07, UC-08 | القسم 7.3 (Menu APIs) | القسم 4.1 (ER Overview) |
| UC-09 → UC-11 | القسم 7.4, 10 (Tables & QR) | القسم 6.2 (QR Security) |
| UC-12, UC-13 | القسم 7.5, 8.2 (Reservations) | — |
| UC-14 → UC-17 | القسم 7.6, 8.1, 8.4 (Orders) | القسم 5 (Transaction Architecture) |
| UC-18 → UC-20 | القسم 7.7, 8.3 (Inventory) | القسم 5.1 (Race Conditions) |
| UC-21 → UC-23 | القسم 7.8 (Reports) | القسم 4.1 (Indexing) |
| UC-24 | القسم 10, 11.2 (Customer Menu App) | القسم 8.1 (Frontend Separation) |
| UC-25 → UC-27 | القسم 9, 11.6–11.9 (Real-time) | القسم 7 (Real-Time Architecture) |

---

*نهاية مستند Use Cases — v1.0. يُغطي 27 حالة استخدام موزَّعة على 7 موديولات وظيفية، مع مصفوفة تتبّع كاملة تربطها بمستندي الـ PRD والـ Architecture لضمان عدم وجود أي فجوة بين المتطلبات والتصميم والتنفيذ.*
