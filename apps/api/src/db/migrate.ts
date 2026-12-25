import '../config';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
async function main() {
  await pool.query(
    'CREATE TABLE IF NOT EXISTS schema_migrations(name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())',
  );
  const dir = path.join(__dirname, 'migrations');
  for (const name of (await readdir(dir)).filter((x) => x.endsWith('.sql')).sort()) {
    const { rows } = await pool.query('SELECT 1 FROM schema_migrations WHERE name=$1', [name]);
    if (rows.length) continue;
    const sql = await readFile(path.join(dir, name), 'utf8');
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query(sql);
      await c.query('INSERT INTO schema_migrations(name) VALUES($1)', [name]);
      await c.query('COMMIT');
      console.log(`Applied ${name}`);
    } catch (e) {
      await c.query('ROLLBACK');
      throw e;
    } finally {
      c.release();
    }
  }
  await pool.end();
}
main().catch((e) => {
  console.error('Migration failed:', e.message);
  process.exit(1);
});
