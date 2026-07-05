# Spec 09: Documentation, Testing & Deployment

## 1. Dependencies
- All previous phases complete

## 2. Tasks

| # | Task | Deliverable |
|---|------|-------------|
| 1 | Swagger/OpenAPI docs for all endpoints | `swagger-output.json` |
| 2 | Socket events documentation | `SOCKET_EVENTS.md` |
| 3 | Test coverage review | Coverage report ≥ 75% on Orders/Inventory |
| 4 | Multi-stage Dockerfile for `apps/api` | Optimized production image |
| 5 | Docker Compose for full stack | `docker-compose.yml` with all services |
| 6 | CI pipeline (GitHub Actions) | `lint → type-check → test → build` |

## 3. API Documentation (Swagger)

Use `swagger-jsdoc` or `zod-to-openapi` to generate OpenAPI 3.0 spec.

```typescript
// config/swagger.ts
import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: { title: 'Restaurant Management API', version: '1.0.0' },
    servers: [{ url: '/api/v1' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
      }
    }
  },
  apis: ['./src/modules/**/*.ts']
};

export const swaggerSpec = swaggerJsdoc(options);
```

Files to document:
- All request/response schemas (Zod → OpenAPI)
- All endpoints from specs 01-08
- Error response shape: `{ success, message, errorCode?, errors? }`

## 4. Dockerfile (Multi-stage)

```dockerfile
# apps/api/Dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json tsconfig.json ./
COPY prisma ./prisma
RUN npm ci
COPY src ./src
RUN npx prisma generate && npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
EXPOSE 4000
CMD ["node", "dist/server.js"]
```

## 5. Docker Compose (Full Stack)

```yaml
services:
  api:
    build: ./apps/api
    ports: ['4000:4000']
    depends_on: [postgres, redis]
    environment:
      DATABASE_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, etc.
  
  admin-panel:
    build: ./apps/admin-panel
    ports: ['3000:3000']
  
  customer-menu:
    build: ./apps/customer-menu
    ports: ['3001:3000']
  
  postgres:
    image: postgres:16
    volumes: [pgdata:/var/lib/postgresql/data]
    ports: ['5432:5432']
  
  redis:
    image: redis:7-alpine
    ports: ['6379:6379']

volumes:
  pgdata:
```

## 6. CI Pipeline (GitHub Actions)

```yaml
name: CI
on: [push, pull_request]
jobs:
  quality:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env: POSTGRES_PASSWORD=test
        ports: ['5432:5432']
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - run: npx prisma generate
      - run: npx prisma migrate dev
      - run: npx tsc --noEmit
      - run: npm run lint
      - run: npm test -- --coverage
```

## 7. Environment Variables (Production)

| Variable | Source | Required |
|----------|--------|----------|
| `DATABASE_URL` | Secret manager / env | Yes |
| `JWT_ACCESS_SECRET` | Secret manager / env | Yes |
| `JWT_REFRESH_SECRET` | Secret manager / env | Yes |
| `CUSTOMER_MENU_APP_URL` | Env | Yes |
| `CORS_ALLOWED_ORIGIN` | Env | Yes |
| `REDIS_URL` | Env (optional, for scaling) | No |

## 8. Production Considerations

| Concern | Solution |
|---------|----------|
| Logging | Use `pino` or `winston` with structured JSON logs |
| Error tracking | Centralized error handler logs to stdout/stderr |
| PM2 process manager | `pm2-runtime` for production Node.js process management |
| Health checks | `GET /health` returns DB connection status |
| Graceful shutdown | `SIGTERM` handler: close Prisma, Socket.io, HTTP server |
| Rate limiting | `express-rate-limit` — separate config for auth vs public vs authenticated routes |
| Security headers | `helmet` middleware |
| CORS | Restrict to Admin Panel domain only |

## 9. Definition of Done
- [ ] All endpoints documented in Swagger UI at `/api/v1/docs`
- [ ] Socket events documented in `SOCKET_EVENTS.md`
- [ ] Test coverage ≥ 75% on Orders + Inventory modules
- [ ] Docker build succeeds locally
- [ ] `docker-compose up` starts all services
- [ ] CI passes on PR (lint → type-check → test → build)
