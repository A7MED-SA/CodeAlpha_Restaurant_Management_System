# Spec 00: Foundation — Monorepo & Project Setup

## Objective
Set up the monorepo structure, TypeScript configs, Prisma schema, Docker Compose, and quality tooling.

## 1. Monorepo Structure
```
restaurant-management-system/
├── apps/
│   └── api/                    # Express + TypeScript backend
├── packages/
│   └── shared-types/           # Zod schemas shared across all apps
├── docker-compose.yml
├── package.json                # npm workspaces root
├── tsconfig.base.json
└── specs/                      # spec files
```

## 2. tasks

| # | Task | Deliverable |
|---|------|-------------|
| 1 | Init npm workspaces root `package.json` | Workspaces: `apps/*`, `packages/*` |
| 2 | `tsconfig.base.json` with `strict: true`, `noUncheckedIndexedAccess: true` | Shared TS config |
| 3 | Init `apps/api` with Express + TS | `src/app.ts`, `server.ts`, workable |
| 4 | Init Prisma + full `schema.prisma` | `prisma/schema.prisma` with all models |
| 5 | `docker-compose.yml` | PostgreSQL 16 + Redis |
| 6 | First migration | All tables created |
| 7 | Init `packages/shared-types` | Importable from `apps/api` |
| 8 | ESLint + Prettier + Husky | Pre-commit: `tsc --noEmit` + lint |
| 9 | Jest + ts-jest + Supertest | `npm test` returns 0 tests |

## 3. Prisma Schema (complete)
Full schema in `docs/Restaurant_Management_System_PRD_EN.md` §5.

Key models: `Branch`, `User`, `MenuItem`, `InventoryItem`, `MenuItemIngredient`, `Table`, `Order`, `OrderItem`, `Reservation`.

Enums: `UserRole`, `TableStatus`, `OrderStatus`, `ReservationStatus`.

Indexes: `User(branchId)`, `MenuItems(branchId)`, `InventoryItem(branchId)`, `Table(branchId, tableNumber)`, `Order(branchId, status)`, `Reservation(branchId, tableId, reservationDate)`.

## 4. Docker Compose
```yaml
services:
  postgres:
    image: postgres:16
    environment: POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD
    ports: ["5432:5432"]
    volumes: [pgdata:/var/lib/postgresql/data]
  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
```

## 5. Environment Variables
| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection |
| `JWT_ACCESS_SECRET` | Access token signing key |
| `JWT_REFRESH_SECRET` | Refresh token signing key |
| `CUSTOMER_MENU_APP_URL` | Base URL for QR codes |
| `CORS_ALLOWED_ORIGIN` | Admin Panel domain |

## 6. File Structure for `apps/api`
```
apps/api/
├── src/
│   ├── config/          # env.ts, prisma.client.ts, socket.config.ts
│   ├── modules/         # auth/, branches/, menu/, tables/, orders/, reservations/, inventory/, reports/
│   │   └── each module: controller.ts, service.ts, route.ts, schema.zod.ts
│   ├── middlewares/     # auth.ts, branchScope.ts, errorHandler.ts, validate.ts
│   ├── sockets/         # index.ts, events.types.ts
│   ├── types/           # express.d.ts
│   ├── utils/           # qrGenerator.ts, responseFormatter.ts
│   └── app.ts           # Express app setup (no server.listen)
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── server.ts            # Entry point
├── tsconfig.json
└── package.json
```

## 7. Middleware Skeleton (to create)
- `config/env.ts` — `dotenv` + typed env vars via Zod
- `config/prisma.client.ts` — singleton PrismaClient
- `middlewares/errorHandler.ts` — centralized error shape
- `middlewares/validate.ts` — Zod validation middleware (PRD §6)
- `utils/AppError.ts` — custom error class with `statusCode`

## 8. Definition of Done
- [ ] `npm run dev` starts server, responds `GET /health` → `200 OK`
- [ ] `npx prisma studio` shows all tables
- [ ] `tsc --noEmit` passes with zero errors
- [ ] `npm test` runs (returns 0 tests, no errors)
