# AGENTS.md — دليل العمل للمساعدات الذكية (AI Assistants)

**المشروع:** نظام إدارة مطعم (Restaurant Management System) — Multi-Branch Edition
**آخر تحديث:** 2026-07-04

---

## 1. هوية المشروع (Identity)

هذا مشروع **Full-Stack Restaurant Management System** بمعمارية **Modular Monolith** يدير فروع متعددة (Multi-Branch). يسبق أي كود فعلي، جميع الخطط متوفرة في `docs/`. مستندات التطوير بالعربية والإنجليزية.

---

## 2. هيكل المشروع المتوقع (Project Structure)

ملاحظة: حاليًا لا يوجد أي كود مصدري — فقط `docs/` وبعض ملفات الإعدادات. أثناء التطوير ستُنشأ:

```
apps/
  api/                  # Backend — Express.js + TypeScript + Prisma
  admin-panel/          # Frontend #1 — React + Vite + Tailwind
  customer-menu/        # Frontend #2 — React + Vite + Tailwind (منفصل تمامًا)
packages/
  shared-types/         # Zod schemas مشتركة بين API و Admin Panel
docs/                   # التوثيق الكامل (6 ملفات)
AGENTS.md               # هذا الملف
```

---

## 3. القرارات المعمارية الحاسمة (Non-Negotiable Decisions)

| القرار | السبب |
|--------|-------|
| **Modular Monolith** لا Microservices | حجم المشروع لا يبرر تعقيد الـ Distributed Systems |
| **PostgreSQL + Prisma** لا MongoDB | النظام يحتاج JOINs و ACID حقيقي، لا مستندات مضمَّنة |
| **Layered Architecture** (Route → Middleware → Controller → Service → Prisma) | قابلية الاستبدال والاختبار — الـ Controller لا يستدعي Prisma مباشرة أبدًا |
| **تطبيقان Frontend منفصلان** لا Route واحد | منع تسريب كود الإدارة لحزمة العميل |
| **Zod للتحقق** لا Joi | استنتاج الأنواع التلقائي (`z.infer`) — حاسم في مشروع TypeScript-first |
| **Socket.io + Rooms** للبث اللحظي | عزل الفروع (Client لا يستقبل بيانات فرع آخر) |
| **Shared DB + Row-Level Scoping** لا Database-per-Branch | تكلفة أقل عند هذا الحجم |

---

## 4. قواعد صارمة (Hard Rules — Do NOT Violate)

### 4.1 طبقات المعمارية
- **Controller لا يستدعي Prisma مباشرة** — دائمًا عبر Service Layer
- **Service لا يعرف شيئًا عن `req`/`res`** — قابل لإعادة الاستخدام خارج HTTP
- **كل منطق الحماية (Auth, Branch Scope, Validation) يُطبَّق في Middleware** وليس في كل Controller على حدة

### 4.2 معاملات قاعدة البيانات
- **كل `createOrder` داخل `prisma.$transaction()`** — بدون استثناء
- **فحص المخزون وخصمه في نفس الحلقة** داخل الـ Transaction (تجنب TOCTOU)
- **آلة الحالة `isValidTransition()`** تُفرض في نقطة واحدة فقط

### 4.3 عزل الفروع (Multi-Branch Isolation)
- **`branchId` إلزامي في كل جدول عملياتي**
- **Middleware `branchScope` يفرض `WHERE branchId = :tokenBranchId` تلقائيًا**
- أي اختبار Integration يجب أن يتحقق من عزل الفروع (مستخدم من فرع A لا يصل لبيانات فرع B)

### 4.4 الأمان (Defense in Depth)
- كلمة المرور الخاطئة ← `401` **برسالة عامة** (لا نذكر أيهما خاطئ — Email أو Password)
- كل طبقة تفترض فشل الطبقات السابقة لها
- Access Token (15 دقيقة) + Refresh Token (7 أيام، **HttpOnly Cookie** فقط لا LocalStorage)

### 4.5 الفرونت
- **React Query** لإدارة Server State (لا Redux ولا Zustand)
- Admin Panel: Vite + React + TypeScript + Tailwind + React Router v6 + TanStack React Query
- Customer Menu: Vite + React + TypeScript + Tailwind فقط (لا React Query — Read-Only)
- **كل Form يستخدم Zod Schema من `shared-types`** — لا تحقق يدوي منفصل
- `refetchInterval` يظل موجودًا كـ Fallback حتى بعد دمج Socket.io

---

## 5. الموديولات وترتيب التطوير (Module Dependency Order)

لا يمكن كسر هذا الترتيب:

```
Auth → Branches/Users → Inventory → Menu → Tables/QR → Orders → Socket.io → Reports
```

- **Orders هو الموديول الأكثر تعقيدًا** — يُبنى أخيرًا في الموديولات العملياتية
- **كل مرحلة Frontend تعتمد على جاهزية Endpoint الـ Backend المقابل** — لا تُبنى على Mock دائم

---

## 6. مراجع الملفات

لمعرفة التفاصيل الكاملة لأي موضوع، اقرأ الملف المناسب:

| الموضوع | الملف |
|---------|-------|
| المتطلبات الكاملة للمنتج | `docs/Restaurant_Management_System_PRD.md` (عربي) أو `docs/Restaurant_Management_System_PRD_EN.md` (إنجليزي) |
| القرارات المعمارية التفصيلية | `docs/Architecture.md` |
| خطة تطوير الباك اند | `docs/Backend_Plan.md` |
| خطة تطوير الفرونت | `docs/Frontend_Plan.md` |
| حالات الاستخدام (27 UC) | `docs/UseCases.md` |

---

## 7. أوامر أساسية

```bash
# وقت التشغيل المحلي
npm run dev             # الخادم الرئيسي

# التحقق من الجودة
npx tsc --noEmit        # Type Check
npm test                 # اختبارات
npm run lint            # ESLint
npm run build           # بناء الإنتاج

# إدارة قاعدة البيانات
npx prisma migrate dev --name <name>   # إنشاء migration جديدة
npx prisma generate                     # توليد Prisma Client
npx prisma studio                       # معاينة البيانات
npx prisma db seed                     # بيانات اختبارية (عند وجود seed)
```

---

## 8. ملاحظات للمساعدات الذكية

- **لا تُنشئ ملفات README.md** أو توثيقًا إلا إذا طلب المستخدم ذلك صراحة
- **لا تُضف تعليقات في الكود** — الكود يجب أن يكون نظيفًا بدون تعليقات
- **لا تفترض وجود مكتبة معينة** — تحقق من `package.json` أولًا
- **التزم بالنمط الموجود** في الملفات المجاورة
- **هذا المشروع في مرحلة ما قبل التطوير** (Pre-Implementation) — معظم الملفات الليست في `docs/` هي إعدادات فقط
