# Spec F09: Testing, Polish & Deployment

## 1. Dependencies
- All previous frontend phases complete
- All backend phases complete

## 2. Tasks

| # | Task | App | Description |
|---|------|-----|-------------|
| 1 | Full Vitest + RTL test suite | Both | Cover all critical pages |
| 2 | Socket.io mock for order tests | Admin Panel | Mock `io()` for `useOrdersSocket` tests |
| 3 | Accessibility audit | Both | Focus on Kitchen Display contrast |
| 4 | Form validation audit | Admin Panel | All forms use `shared-types` Zod schemas |
| 5 | Responsive check | Customer Menu | Mobile sizes: 320px, 375px, 414px |
| 6 | Production build optimization | Both | Check bundle sizes |
| 7 | Nginx config for serving static files | Both | Production serving |
| 8 | Dockerfile for each app | Both | Multi-stage builds |

## 3. Critical Test Coverage (Minimum)

| Page/Component | Tests |
|----------------|-------|
| Login | Validation, success, error, redirect |
| OrderForm | Cart add/remove, submit, error messages |
| OrdersBoard | Kanban rendering, status transitions |
| KitchenDisplay | Real-time update, large text, no prices |
| MenuView (Customer) | Data rendering, invalid QR, loading state |
| ProtectedRoute | Auth guard, role guard |

## 4. Socket.io Mock Pattern

```typescript
// Test utility for mocking Socket.io
vi.mock('socket.io-client', () => ({
  io: vi.fn(() => ({
    on: vi.fn(),
    disconnect: vi.fn(),
  })),
}));
```

## 5. Accessibility Checklist

| Check | Tool |
|-------|------|
| Color contrast in Kitchen Display | axe-core / Lighthouse |
| Keyboard navigation for OrderForm | Manual test |
| Focus management in modals | RTL + axe |
| Screen reader labels on icon buttons | RTL |
| Touch target sizes (mobile) | Manual test |

## 6. Form Validation Audit

Verify for every form in Admin Panel:
- [ ] Uses Zod schema from `packages/shared-types` (not manual validation)
- [ ] Error messages match backend validation messages
- [ ] Submit button disabled while validation fails
- [ ] Field-level errors shown inline

## 7. Production Build

### Nginx Config (example for admin-panel)
```nginx
server {
  listen 80;
  root /usr/share/nginx/html;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }

  # Caching for static assets
  location /assets/ {
    expires 1y;
    add_header Cache-Control "public, immutable";
  }
}
```

### Dockerfile (admin-panel)
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

## 8. Bundle Size Targets

| App | Target (gzip) |
|-----|---------------|
| Admin Panel | < 200KB |
| Customer Menu | < 50KB |

## 9. Definition of Done
- [ ] All critical pages have Vitest + RTL tests passing
- [ ] Bundle size targets met
- [ ] Docker images build successfully
- [ ] Nginx serves both apps in production
- [ ] Lighthouse score ≥ 90 for Customer Menu on mobile
- [ ] All forms use `shared-types` Zod schemas (code review passes)
