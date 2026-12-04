# Multi-stage Dockerfile for TuTe Fund (Next.js 16 + Prisma + SQL Server)
FROM node:22-bookworm-slim AS base
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates curl && rm -rf /var/lib/apt/lists/*

# 1. Cai dependencies va generate Prisma Client
FROM base AS deps
COPY package.json package-lock.json .npmrc patch-next-font-loader.js ./
COPY prisma ./prisma
RUN npm ci

# 2. Build Next.js standalone bundle
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Gia tri gia chi dung luc build, gia tri that lay tu .env khi container chay
ENV DATABASE_URL="sqlserver://localhost:1433;database=crowdfund_vn;user=sa;password=BuildOnly123!;encrypt=true;trustServerCertificate=true"
ENV NEXTAUTH_SECRET="build-time-placeholder-secret"
RUN npx prisma generate && npm run build

# 3. Runner toi gian
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN groupadd --system --gid 1001 nodejs && useradd --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
