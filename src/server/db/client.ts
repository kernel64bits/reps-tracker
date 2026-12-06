import { Pool } from "pg";
import { readEnv } from "../config/env";
const globalDb = globalThis as unknown as { repsPool?: Pool };
export function getPool() {
  if (!globalDb.repsPool) {
    globalDb.repsPool = new Pool({ connectionString: readEnv().DATABASE_URL, max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 });
  }
  return globalDb.repsPool;
}
