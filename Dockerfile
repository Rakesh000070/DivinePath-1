# syntax=docker/dockerfile:1.7

# -----------------------------------------------------------------------------
# Stage 1: Build Vite frontend bundle
# -----------------------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app

# Optional build-time public browser key for interactive Google Maps embed.
# Never pass server-only secrets (GEMINI_API_KEY, JWT_SECRET, MONGODB_URI, WEATHER_API_KEY) as build args.
ARG VITE_GOOGLE_MAPS_API_KEY=""
ARG VITE_GOOGLE_MAPS_MAP_ID="DEMO_MAP_ID"
ENV VITE_GOOGLE_MAPS_API_KEY=${VITE_GOOGLE_MAPS_API_KEY}
ENV VITE_GOOGLE_MAPS_MAP_ID=${VITE_GOOGLE_MAPS_MAP_ID}

COPY package.json ./
RUN npm install --no-audit --no-fund

COPY . .
RUN npm run build

# -----------------------------------------------------------------------------
# Stage 2: Minimal production runtime (non-root Node 22)
# -----------------------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
COPY --from=builder /app/server.ts ./server.ts

RUN chown -R node:node /app
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/v1/health || exit 1

CMD ["node", "server.ts"]
