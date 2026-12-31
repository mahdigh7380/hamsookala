#!/usr/bin/env node
'use strict';

/**
 * Prepare legacy databases without asking Prisma to add a required column to
 * rows that do not have a value yet. This script is intentionally safe to run
 * on every deploy: a fresh database is left for `prisma db push`, while an
 * existing users table only receives missing usernames.
 */
const { Client } = require('pg');

async function prepareDatabase() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required for the database preparation step');
  }

  const client = new Client({ connectionString });
  await client.connect();
  let transactionOpen = false;
  try {
    await client.query('BEGIN');
    transactionOpen = true;
    // Serialize deploys that try to repair the same legacy table.
    await client.query('SELECT pg_advisory_xact_lock(813847261)');

    const table = await client.query(
      'SELECT to_regclass(\'public.users\') IS NOT NULL AS "usersTable"',
    );
    if (!table.rows[0]?.usersTable) {
      await client.query('COMMIT');
      transactionOpen = false;
      console.log('No users table yet; prisma db push will create the schema.');
      return;
    }

    await client.query('LOCK TABLE "users" IN SHARE ROW EXCLUSIVE MODE');
    const column = await client.query(
      `SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'users'
         AND column_name = 'username'`,
    );
    if (!column.rowCount) {
      // Keep it nullable until every legacy row has been backfilled.
      await client.query('ALTER TABLE "users" ADD COLUMN "username" TEXT');
    }

    const result = await client.query(
      'SELECT "id", "username" FROM "users" ORDER BY "id" FOR UPDATE',
    );
    const usedUsernames = new Map();
    for (const row of result.rows) {
      const username = typeof row.username === 'string' ? row.username.trim() : '';
      if (!username) continue;
      if (usedUsernames.has(username)) {
        throw new Error(
          `Duplicate existing username "${username}"; resolve it before deploying without deleting user data`,
        );
      }
      usedUsernames.set(username, row.id);
    }

    let backfilled = 0;
    for (const row of result.rows) {
      const current = typeof row.username === 'string' ? row.username.trim() : '';
      if (current) continue;
      const base = `user_${String(row.id).slice(-12)}`;
      let candidate = base;
      let suffix = 2;
      while (usedUsernames.has(candidate)) candidate = `${base}_${suffix++}`;
      await client.query('UPDATE "users" SET "username" = $1 WHERE "id" = $2', [
        candidate,
        row.id,
      ]);
      usedUsernames.set(candidate, row.id);
      backfilled += 1;
    }

    await client.query('ALTER TABLE "users" ALTER COLUMN "username" SET NOT NULL');
    await client.query(
      'CREATE UNIQUE INDEX IF NOT EXISTS "users_username_key" ON "users" ("username")',
    );
    await client.query('COMMIT');
    transactionOpen = false;
    console.log(`Legacy username preparation complete; backfilled ${backfilled} row(s).`);
  } catch (error) {
    if (transactionOpen) await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    await client.end();
  }
}

prepareDatabase().catch((error) => {
  console.error(`Database preparation failed: ${error.message}`);
  process.exitCode = 1;
});
