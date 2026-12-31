import { defineConfig, env } from '@prisma/config';
import { createPrismaPgAdapter } from './src/common/prisma/prisma.adapter';
import { loadPrismaEnv } from './src/common/prisma/prisma.env';

loadPrismaEnv();

export default defineConfig({
  schema: './prisma/schema.prisma',
  migrations: { path: './prisma/migrations' },
  engine: 'js',
  experimental: { adapter: true },
  adapter: async () => createPrismaPgAdapter(env('DATABASE_URL')),
});
