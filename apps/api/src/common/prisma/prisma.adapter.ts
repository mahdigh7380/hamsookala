import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

/**
 * Create the PostgreSQL driver adapter used by both Prisma Client and the
 * Prisma CLI. Prisma 6.19's pg adapter does not map PostgreSQL OID 18 (`char`)
 * or OID 19 (`name`), which are used by its own migration catalog. Both are
 * text-like aliases, so expose that metadata as TEXT (OID 25); values and SQL
 * are not changed.
 */
export function createPrismaPgAdapter(connectionString: string) {
  const pool = new Pool({ connectionString });
  const query = pool.query.bind(pool) as (...args: any[]) => Promise<any>;

  pool.query = (async (...args: any[]) => {
    const result = await query(...args);
    for (const field of result.fields ?? []) {
      if (field.dataTypeID === 18 || field.dataTypeID === 19) field.dataTypeID = 25;
    }
    return result;
  }) as typeof pool.query;

  return new PrismaPg(pool, { disposeExternalPool: true });
}
