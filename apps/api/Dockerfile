FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* turbo.json ./
COPY packages/config/package.json packages/config/
COPY packages/shared/package.json packages/shared/
COPY packages/privacy/package.json packages/privacy/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile || pnpm install

FROM deps AS build
COPY packages/ packages/
COPY apps/api/ apps/api/
RUN pnpm --filter @reprobug/shared build \
 && pnpm --filter @reprobug/privacy build \
 && pnpm --filter @reprobug/api db:generate \
 && pnpm --filter @reprobug/api build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S reprobug && adduser -S reprobug -G reprobug
COPY --from=build /app /app
USER reprobug
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/v1/health || exit 1
CMD ["sh", "-c", "pnpm --filter @reprobug/api db:migrate && node apps/api/dist/index.js"]
