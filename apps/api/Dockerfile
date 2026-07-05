FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY apps/api/package.json apps/api/tsconfig.json apps/api/
COPY packages ./packages
RUN npm ci
COPY apps/api/prisma apps/api/prisma
COPY apps/api/src apps/api/src
RUN cd apps/api && npx prisma generate && npx tsc

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/prisma ./prisma
EXPOSE 4000
CMD ["node", "dist/server.js"]
