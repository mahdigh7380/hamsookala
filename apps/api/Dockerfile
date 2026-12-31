FROM node:22-alpine AS builder
RUN apk add --no-cache openssl
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/

# Client-engine generation uses Prisma's bundled WASM schema engine. A
# placeholder URL lets the build validate the schema without a database;
# the runtime container receives the real DATABASE_URL from compose.
ENV DATABASE_URL=postgresql://hamsookala:hamsookala_dev_pass@postgres:5432/hamsookala?schema=public \
    PRISMA_CLI_QUERY_ENGINE_TYPE=client \
    PRISMA_CLIENT_ENGINE_TYPE=client \
    PRISMA_HIDE_UPDATE_MESSAGE=1
RUN npm install --workspace=@hamsookala/shared --workspace=@hamsookala/api --include-workspace-root --ignore-scripts

COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

RUN npm run build --workspace=@hamsookala/shared
RUN npm run prisma:generate --workspace=@hamsookala/api
RUN npm run build --workspace=@hamsookala/api

FROM node:22-alpine AS runner
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production \
    PRISMA_CLI_QUERY_ENGINE_TYPE=client \
    PRISMA_CLIENT_ENGINE_TYPE=client \
    PRISMA_HIDE_UPDATE_MESSAGE=1

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json
# Do not copy prisma.config.ts: its source imports are not present at runtime.
# The JS config loads the compiled adapter from apps/api/dist instead.
COPY --from=builder /app/apps/api/prisma.config.runtime.js ./apps/api/prisma.config.js

EXPOSE 4000
CMD ["node", "apps/api/dist/src/main.js"]
