// Recreates the e2e-only database (reps_e2e) from scratch. Never touches any other database.
import { Pool } from "pg";

const target = new URL(process.env.E2E_DATABASE_URL ?? "");
const name = target.pathname.slice(1);
if (name !== "reps_e2e") throw new Error(`Refusing to reset "${name}": only reps_e2e may be reset`);

const admin = new URL(target);
admin.pathname = "/postgres";
const pool = new Pool({ connectionString: admin.toString() });
try {
  await pool.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await pool.query(`CREATE DATABASE ${name}`);
  console.log(`Recreated ${name}`);
} finally {
  await pool.end();
}
