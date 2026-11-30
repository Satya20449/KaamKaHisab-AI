FROM node:22-alpine AS builder
WORKDIR /app

COPY shared ./shared
COPY backend/package*.json ./backend/
RUN npm --prefix backend ci

COPY backend/tsconfig.json ./backend/
COPY backend/src ./backend/src
RUN npm --prefix backend run build

FROM node:22-alpine AS runner
WORKDIR /app/backend
ENV NODE_ENV=production
ENV PORT=4000
ENV START_SERVER=true

COPY --from=builder /app/backend/package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/backend/dist ./dist
COPY backend/fonts ./fonts

RUN mkdir -p /app/backend/data /app/backend/uploads
EXPOSE 4000

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/health || exit 1

CMD ["node", "dist/backend/src/server.js"]
