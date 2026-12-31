/**
 * Runtime Prisma config for the production image. The image contains compiled
 * JavaScript (not the TypeScript source tree), so use the compiled pg adapter.
 * The builder continues to use prisma.config.ts.
 */
const { defineConfig, env } = require('@prisma/config');
const { createPrismaPgAdapter } = require('./dist/src/common/prisma/prisma.adapter');
const { loadPrismaEnv } = require('./dist/src/common/prisma/prisma.env');

loadPrismaEnv();

module.exports = defineConfig({
  schema: './prisma/schema.prisma',
  migrations: { path: './prisma/migrations' },
  engine: 'js',
  experimental: { adapter: true },
  adapter: async () => createPrismaPgAdapter(env('DATABASE_URL')),
});
