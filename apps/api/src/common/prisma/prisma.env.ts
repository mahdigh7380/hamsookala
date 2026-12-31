import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';

/**
 * Prisma's config loader deliberately disables its own dotenv handling. Load
 * the same two files as the Nest application without overwriting variables
 * already supplied by the process manager or container runtime.
 */
export function loadPrismaEnv() {
  const envFiles = [
    resolve(process.cwd(), '.env'),
    resolve(process.cwd(), '../../.env'),
  ];

  for (const path of envFiles) {
    if (existsSync(path)) config({ path });
  }
}
