FROM node:22-alpine AS builder
WORKDIR /app
# Next bakes rewrites during `next build`; use the Compose API hostname here,
# not the runner's localhost, or browser API requests will target the web container.
ENV API_INTERNAL_URL=http://api:4000 \
    NEXT_PUBLIC_API_URL=/api/v1

COPY package.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/web/package.json ./apps/web/

RUN npm install --workspace=@hamsookala/shared --workspace=@hamsookala/web --include-workspace-root

COPY packages/shared ./packages/shared
COPY apps/web ./apps/web

RUN npm run build --workspace=@hamsookala/shared
RUN npm run build --workspace=@hamsookala/web

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/web/.next ./apps/web/.next
COPY --from=builder /app/apps/web/public ./apps/web/public
COPY --from=builder /app/apps/web/package.json ./apps/web/package.json
COPY --from=builder /app/apps/web/next.config.mjs ./apps/web/next.config.mjs

EXPOSE 3000
CMD ["npm", "run", "start", "--workspace=@hamsookala/web"]
