# Frontend Implementation Plan
## نظام إدارة مطعم (Restaurant Management System) — Multi-Branch Edition

| البند | التفاصيل |
|---|---|
| المستندات المرجعية | Restaurant_Management_System_PRD.md (v4.0), Architecture.md (v1.0), UseCases.md (v1.0), Backend_Plan.md (v1.0) |
| الإصدار | v1.0 |
| التاريخ | 2026-07-04 |
| النطاق | `apps/admin-panel` + `apps/customer-menu` + `packages/shared-types` |
| **قيد أساسي** | لا يمكن البدء في أي شاشة تعتمد على بيانات حقيقية قبل جاهزية الـ Endpoint المقابل لها في `Backend_Plan.md` — الترتيب أدناه مبني على مطابقة كل مرحلة Frontend بالمرحلة Backend المكافئة لها، وليس بالتوازي الكامل الاعتباطي |

---

## 1. مبدأ التوازي المشروط (Conditional Parallelism)

الفرونت لا ينتظر اكتمال الباك اند بالكامل، لكنه أيضًا لا يعمل بمعزل تام عنه. الاستراتيجية المتبعة هنا:

```
Backend Phase N مكتملة (API + Tests) ──► Frontend Phase N تبدأ (تستهلك API حقيقي، لا Mock دائم)
```

> **قرار مرفوض:** بناء كل شاشات الفرونت أولًا على بيانات وهمية (Mock JSON) ثم "توصيلها" بالـ API لاحقًا دفعة واحدة. **السبب:** هذا النمط يُخفي أخطاء التكامل (Integration Bugs) — مثل اختلاف شكل الاستجابة الفعلية عن المتوقَّع، أو حالات خطأ لم يُفكَّر فيها أثناء التصميم الوهمي — حتى مرحلة متأخرة جدًا يصعب فيها الإصلاح رخيصًا. **البديل المعتمَد:** كل شاشة تُبنى فقط بعد أن يكون الـ Endpoint الخاص بها **حيًّا وقابلًا للاستدعاء الفعلي**، ولو كانت بياناته الأولية قليلة (Seed Data بسيطة تكفي للتطوير).

---

## 2. المرحلة 0: التأسيس المشترك (Foundation)

### 2.1 المهام

| # | المهمة | التطبيق | الناتج |
|---|---|---|---|
| 0.1 | تهيئة `apps/admin-panel` (Vite + React + TypeScript) | Admin Panel | مشروع فارغ قابل للتشغيل |
| 0.2 | تهيئة `apps/customer-menu` (Vite + React + TypeScript، **إعدادات منفصلة تمامًا**) | Customer Menu | مشروع فارغ منفصل، Build مستقل |
| 0.3 | تثبيت وإعداد Tailwind CSS في كلا التطبيقين (`tailwind.config.ts` منفصل لكل واحد) | كلاهما | نظام تصميم أساسي جاهز |
| 0.4 | تثبيت React Router v6 (Admin Panel فقط بصيغته الكاملة؛ Customer Menu يحتاج مسارًا واحدًا فقط تقريبًا) | كلاهما (بدرجات مختلفة) | |
| 0.5 | تثبيت TanStack React Query (Admin Panel فقط — راجع Architecture.md §8.2 لتبرير عدم استخدامه في Customer Menu) | Admin Panel فقط | |
| 0.6 | إعداد `packages/shared-types`: نسخ/استيراد Zod Schemas من `apps/api` (بدء بموديول Auth فقط، والباقي يُضاف تباعًا مع كل مرحلة Backend) | مشترك | |
| 0.7 | `apiClient.ts` (axios instance + Interceptor لتجديد التوكن تلقائيًا — منطق UC-02) | Admin Panel فقط | Customer Menu يستخدم `fetch` بسيط بلا Interceptors لأنه لا يحتاج مصادقة أصلًا |
| 0.8 | إعداد Vitest + React Testing Library في كلا التطبيقين | كلاهما | |
| 0.9 | إعداد متغيرات البيئة: `VITE_API_URL`, `VITE_SOCKET_URL` (Admin Panel) / `VITE_API_URL` فقط (Customer Menu) | كلاهما | |

### 2.2 معيار إنهاء المرحلة
- [ ] كلا التطبيقين يعملان محليًا على منفذين مختلفين (`localhost:5173`, `localhost:5174`) دون تداخل
- [ ] `npm run build` لكل تطبيق يُنتج `dist/` منفصلًا تمامًا؛ فحص يدوي أن حزمة `customer-menu` لا تحتوي أي إشارة لمسارات `/dashboard` أو `/inventory` (تأكيد عملي لـ ADR-04 في Architecture.md)

---

## 3. المرحلة 1: المصادقة والتخطيط العام (Auth Shell — Admin Panel فقط)

> **تعتمد على:** Backend Phase 1 (Auth & Access) مكتملة فعليًا.

### 3.1 ترتيب التنفيذ الداخلي (يتكرر هذا النمط لكل صفحة لاحقة)

```
1. types.ts (أو استيراد من shared-types)  → تعريف شكل البيانات المتوقَّع أولًا
2. services/*.ts (استدعاء API)             → دالة واحدة نقية، منفصلة عن أي UI
3. hooks/use*.ts (React Query wrapper)     → useQuery / useMutation حول الخطوة 2
4. components/*.tsx (UI بلا منطق حالة)     → عرض بحت (Presentational)
5. pages/*.tsx (تجميع الـ Hook + الـ Components)
6. tests/*.spec.tsx
```

### 3.2 المهام

| # | المهمة | مرجع UC |
|---|---|---|
| 1.1 | `hooks/useAuth.ts` (Context API بسيط — راجع Architecture.md §8.2 لتبرير عدم استخدام Redux) | UC-01 |
| 1.2 | `pages/Login.tsx` + نموذج بـ Zod (من `shared-types`) للتحقق الفوري قبل الإرسال | UC-01 |
| 1.3 | `routes/ProtectedRoute.tsx` (الكود موثَّق في PRD §11.6) | راجع Architecture.md §6 (Defense in Depth Layer 1) |
| 1.4 | `components/Layout/Sidebar.tsx` — يعرض عناصر القائمة الجانبية **بناءً على `role`** (لا إظهار رابط `Branches` مثلًا إن لم يكن Super Admin) | UC-01 |
| 1.5 | Axios Interceptor لتجديد التوكن الصامت عند 401 (منطق UC-02 الكامل) | UC-02 |
| 1.6 | صفحة `Unauthorized.tsx` (عند محاولة وصول لمسار غير مصرَّح) | — |

### 3.3 معيار إنهاء المرحلة
- [ ] تسجيل دخول بحساب Waiter → Sidebar يعرض فقط `/tables` و`/orders`، بلا أي رابط لـ `/inventory` أو `/reports`
- [ ] محاولة كتابة `/inventory` يدويًا في شريط العنوان أثناء جلسة Waiter → توجيه فوري لـ `/unauthorized` (تأكيد أن Layer 1 من Defense in Depth يعمل، **مع العلم أن هذا لا يغني عن اختبار Backend المكافئ من المرحلة 1 في Backend_Plan.md**)

---

## 4. المرحلة 2: إدارة الفروع والمستخدمين (Super Admin Screens)

> **تعتمد على:** Backend Phase 2 مكتملة.

| # | المهمة | مرجع UC |
|---|---|---|
| 2.1 | `pages/BranchesOverview.tsx` (جدول + إمكانية إنشاء فرع) | UC-03, UC-23 (جزئيًا — الرسم البياني الكامل يُؤجَّل لمرحلة Reports) |
| 2.2 | `pages/UsersManagement.tsx` (قائمة موظفين + نموذج إضافة، الحقول المتاحة في النموذج تتغيّر حسب دور المستخدم الحالي — Super Admin يرى كل الأدوار، Manager يرى Waiter/Kitchen فقط) | UC-06 |
| 2.3 | Modal تأكيد إضافي عند تعطيل فرع لديه طلبات نشطة (`requiresConfirmation` القادم من الـ Backend في UC-05) | UC-05 |

---

## 5. المرحلة 3: القائمة والمخزون (Menu & Inventory Management)

> **تعتمد على:** Backend Phase 3 مكتملة.

| # | المهمة | مرجع UC |
|---|---|---|
| 3.1 | `pages/Inventory.tsx` — جدول بتلوين الصفوف تلقائيًا (أحمر) عند `quantityInStock < reorderThreshold` (منطق عرض بحت، الحساب فعليًا في الـ Backend) | UC-18, UC-19, UC-20 |
| 3.2 | `pages/MenuManagement.tsx` — نموذج إضافة صنف يتضمن **Dropdown متعدد الاختيار لربط المكوّنات** (`MenuItemIngredient`)، يجلب قائمة `InventoryItem` المتاحة عبر `useQuery` منفصل | UC-07 |
| 3.3 | زر "إخفاء مؤقت" (toggle `isAvailable`) منفصل بصريًا عن زر "حذف نهائي"، لتوضيح الفرق للمستخدم بين الحالتين الموضَّحتين في UC-08 (Soft Delete المنطقي) | UC-08 |

---

## 6. المرحلة 4: الطاولات وQR (Tables & QR — للموظفين)

> **تعتمد على:** Backend Phase 4 مكتملة.

| # | المهمة | مرجع UC |
|---|---|---|
| 4.1 | `pages/Tables.tsx` — `TableMap.tsx` كـ Grid تفاعلي، كل خلية بلون يعكس `status` (`AVAILABLE`=أخضر, `OCCUPIED`=أحمر, `RESERVED`=أصفر) | UC-09, UC-11 |
| 4.2 | زر "طباعة QR" لكل طاولة → يفتح `GET /tables/:id/qrcode` في نافذة/تبويب جديد جاهز للطباعة مباشرة (`window.print()`) | UC-10 |
| 4.3 | نموذج تحديث حالة طاولة يدويًا، مع تعطيل خيار `AVAILABLE` في الواجهة إن كانت الطاولة مرتبطة بطلب غير مكتمل (تحسين UX يعكس القيد الموجود أصلًا في الـ Backend من UC-11 E1 — **تكرار القيد في الواجهة لا يُغني عنه في الـ Backend، بل يحسّن التجربة فقط**) | UC-11 |

---

## 7. المرحلة 5: الطلبات — الأعقد في الفرونت بأكمله (Orders — UC-14 → UC-17)

> **تعتمد على:** Backend Phase 5 (Orders، النواة الحرجة) مكتملة بالكامل، بما في ذلك اختبارات الـ Concurrency.
> **هذه المرحلة توازي زمنيًا Backend Phase 7 (Socket.io) — لا يمكن بناء `OrdersBoard.tsx` بتحديثه اللحظي الكامل قبل جاهزية Socket.io، لذا تُقسَّم هذه المرحلة داخليًا لجزأين.**

### 7.1 الجزء الأول: التدفق الأساسي عبر REST فقط (بدون Real-time بعد)

| # | المهمة | مرجع UC |
|---|---|---|
| 5.1 | `components/OrderForm.tsx` (Modal) — بناء الـ Cart المحلي عبر `useState<CartItem[]>` بسيط (راجع Architecture.md §8.2 — لا Global State هنا) | UC-14 |
| 5.2 | `useMutation` لإرسال `POST /orders` + معالجة رسائل الخطأ تحديدًا: `400` (صنف غير متاح) و`409` (مخزون غير كافٍ) بعرض رسالة واضحة للويتر وليس Toast عام غامض | UC-14 (Alternate/Exception Flows) |
| 5.3 | `pages/OrdersBoard.tsx` بعرض Kanban ثابت (Polling كل 10 ثوانٍ عبر `refetchInterval` مؤقتًا، إلى حين دمج Socket.io في الجزء الثاني) | UC-16 (بدون لحظية بعد) |
| 5.4 | `components/AddItemsModal.tsx` لإضافة أصناف لطلب مفتوح | UC-15 |

### 7.2 الجزء الثاني: دمج Socket.io (بعد اكتمال Backend Phase 7)

| # | المهمة | مرجع UC |
|---|---|---|
| 5.5 | `hooks/useOrdersSocket.ts` (الكود الكامل في PRD §11.4) | UC-25, UC-26 |
| 5.6 | استبدال `refetchInterval` في `OrdersBoard.tsx` بـ `queryClient.invalidateQueries()` عند استقبال الأحداث اللحظية — **لكن الإبقاء على `refetchInterval` بقيمة أعلى (60 ثانية مثلًا) كطبقة Fallback**، لا حذفه بالكامل (راجع Architecture.md §7.3 — Graceful Degradation) | UC-25, UC-26 |
| 5.7 | `pages/KitchenDisplay.tsx` — شاشة منفصلة كليًا عن `OrdersBoard.tsx` (لا إعادة استخدام نفس الـ Component)، لأن متطلبات العرض مختلفة جذريًا (بلا أسعار، خط أكبر، بلا Sidebar) | UC-16, UC-25 |
| 5.8 | زر "إلغاء الطلب" في `OrdersBoard.tsx` يظهر فقط لدور `BRANCH_MANAGER`/`SUPER_ADMIN` بعد حالة `PREPARING` (تحقق `role` على مستوى الـ Component، مع العلم أن الحماية الفعلية Backend-side دائمًا) | UC-17 |

### 7.3 معيار إنهاء المرحلة (الأكثر أهمية في مستند الفرونت بأكمله)
- [ ] إنشاء طلب من `OrdersBoard` يظهر فوريًا (< 1 ثانية) في `KitchenDisplay` مفتوحة على جهاز/متصفح آخر بنفس الفرع
- [ ] نفس الاختبار مع متصفح مفتوح على فرع مختلف → **لا يظهر شيء إطلاقًا** (تأكيد عملي على عزل الـ Rooms، PRD §11.9)
- [ ] فصل اتصال الإنترنت مؤقتًا أثناء عرض `OrdersBoard` ثم إعادته → البيانات تتزامن تلقائيًا خلال دقيقة كحد أقصى عبر الـ Fallback Polling، دون تجميد الواجهة

---

## 8. المرحلة 6: الحجوزات (Reservations — UC-12, UC-13)

> **تعتمد على:** Backend Phase 6 مكتملة. **يمكن تنفيذها بالتوازي مع المرحلة 5 الجزء الثاني**، لأنها لا تعتمد على Socket.io إطلاقًا.

| # | المهمة | مرجع UC |
|---|---|---|
| 6.1 | `pages/Reservations.tsx` — نموذج + جدول، مع Date/Time Picker يمنع اختيار تاريخ ماضٍ على مستوى الواجهة (تكرار UX لقيد Zod الموجود في الـ Backend) | UC-12 |
| 6.2 | عرض رسالة تعارض واضحة عند استقبال `409` من الـ Backend (وليس رسالة خطأ عامة) | UC-12 E1 |
| 6.3 | زر إلغاء حجز | UC-13 |

---

## 9. المرحلة 7: التقارير (Reports — UC-21 → UC-23)

> **تعتمد على:** Backend Phase 8 مكتملة.

| # | المهمة | مرجع UC |
|---|---|---|
| 7.1 | `pages/Reports.tsx` — Recharts Line Chart (مبيعات يومية) + Bar Chart (أكثر الأصناف مبيعًا) | UC-21, UC-22 |
| 7.2 | حالة "لا توجد بيانات" مصمَّمة بوضوح (رسم بياني فارغ بدل رسالة نصية باهتة) عند عدم وجود مبيعات لليوم المختار | UC-21 (Alternate Flow) |
| 7.3 | قسم إضافي داخل `BranchesOverview.tsx` (من المرحلة 2) يُستكمَل الآن بالرسم البياني المقارن الفعلي بعد جاهزية `GET /reports/branches-comparison` | UC-23 |

---

## 10. المرحلة 8: تطبيق العميل (Customer Menu App — UC-24)

> **مستقلة تمامًا زمنيًا** عن كل المراحل أعلاه بعد اكتمال Backend Phase 4 (Tables & QR) — يمكن تنفيذها في أي وقت بعد ذلك بالتوازي مع أي مرحلة Admin Panel لاحقة، لأنها لا تشارك أي كود UI مع Admin Panel.

| # | المهمة | مرجع UC |
|---|---|---|
| 8.1 | `pages/MenuView.tsx` (الكود الكامل في PRD §11.5) | UC-24 |
| 8.2 | `pages/NotFound.tsx` — رسالة واضحة وودّية (العميل ليس مطالبًا بفهم مصطلحات تقنية مثل "qrToken غير صالح") | UC-24 E1 |
| 8.3 | `components/CategoryTabs.tsx` + `components/MenuItemCard.tsx` — Components عرض بحت بلا أي حالة داخلية معقدة | UC-24 |
| 8.4 | تحسين الأداء: `loading="lazy"` على صور الأصناف، وضغط الصور عبر بناء (Build-time)، نظرًا لأن الجمهور المستهدف يفتح التطبيق عبر بيانات موبايل داخل المطعم (قد تكون شبكة ضعيفة) | راجع Architecture.md §8.1 — تبرير فصل الحزمة |

### معيار إنهاء المرحلة
- [ ] فتح رابط QR على شبكة محاكاة بسرعة 3G بطيئة (عبر أدوات المتصفح للمحاكاة) → القائمة تظهر خلال زمن مقبول (هدف: أقل من 3 ثوانٍ لأول عرض محتوى)
- [ ] فحص حجم حزمة `customer-menu` النهائية (`dist/`) والتأكد أنه أصغر بشكل ملحوظ من حزمة `admin-panel` (تأكيد كمي على ADR-04)

---

## 11. المرحلة 9: الاختبار الشامل والتلميع (Polish & Full Testing)

| # | المهمة |
|---|---|
| 9.1 | اختبارات Vitest + RTL لكل صفحة حرجة: `Login`, `OrderForm`, `OrdersBoard` (مع Mock لـ Socket.io)، `MenuView` |
| 9.2 | اختبار Accessibility أساسي (تباين الألوان في `KitchenDisplay` تحديدًا مهم لأن الشاشة تُستخدَم في بيئة عمل بإضاءة متفاوتة) |
| 9.3 | مراجعة أن كل نموذج (Form) في Admin Panel يستخدم فعليًا Zod Schema من `packages/shared-types` وليس تحققًا يدويًا منفصلًا (فحص Code Review صريح لهذه النقطة تحديدًا) |
| 9.4 | Responsive Check لـ Customer Menu App تحديدًا على مقاسات موبايل شائعة (هو التطبيق الوحيد الذي يُستخدَم غالبًا من موبايل حصريًا) |
| 9.5 | بناء الإنتاج لكلا التطبيقين + تفعيلهما خلف Nginx ضمن `docker-compose.yml` (راجع Architecture.md §9.1) |

---

## 12. جدول ملخص التسلسل الزمني (Summary Timeline)

| المرحلة | يعتمد على (Backend) | مدة تقديرية | ملاحظة توازي |
|---|---|---|---|
| 0 | — | 1-2 يوم | — |
| 1 | Backend Phase 1 | 2 يوم | — |
| 2 | Backend Phase 2 | 1-2 يوم | — |
| 3 | Backend Phase 3 | 2-3 أيام | — |
| 4 | Backend Phase 4 | 1-2 يوم | — |
| 5 (جزء 1) | Backend Phase 5 | 3 أيام | — |
| 5 (جزء 2) | Backend Phase 7 | 2-3 أيام | يمكن موازاتها مع المرحلة 6 |
| 6 | Backend Phase 6 | 1-2 يوم | يوازي المرحلة 5 (جزء 2) |
| 7 | Backend Phase 8 | 1-2 يوم | — |
| 8 (Customer Menu) | Backend Phase 4 فقط | 1-2 يوم | مستقلة تمامًا، يمكن تنفيذها في أي وقت بعد Phase 4 |
| 9 | كل ما سبق | 2-3 أيام | — |

**الإجمالي التقديري: ~17-23 يوم عمل** (مطوّر واحد بدوام كامل على الفرونت، بافتراض أن الباك اند يسبقه بمرحلة واحدة على الأقل دائمًا وفق قيد القسم 1).

---

*نهاية خطة الفرونت — v1.0. كل مرحلة مقيَّدة صراحةً بجاهزية المرحلة المكافئة في `Backend_Plan.md`، وكل مهمة مربوطة بمرجع UC من `UseCases.md`، لضمان تكامل المستندات الأربعة (PRD, Architecture, UseCases, Backend/Frontend Plans) كوحدة واحدة متماسكة.*
