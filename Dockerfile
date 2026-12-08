FROM node:24-bookworm-slim AS frontend
WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
ARG VITE_GOOGLE_CLIENT_ID
RUN test -n "$VITE_GOOGLE_CLIENT_ID" && npm run build

FROM node:24-bookworm-slim AS backend
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/prisma ./prisma
COPY backend/prisma.config.ts ./
RUN DATABASE_URL=postgresql://localhost/build ./node_modules/.bin/prisma generate
COPY backend/src ./src
COPY --from=frontend /build/dist /app/frontend/dist
ENV NODE_ENV=production HOST=0.0.0.0 PORT=5000 RUN_AI_WORKER=false
USER node
EXPOSE 5000
CMD ["node", "src/server.js"]
