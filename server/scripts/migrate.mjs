import fs from 'node:fs/promises';
import path from 'node:path';
import { assertRuntimeConfiguration, serverRoot } from '../src/config.mjs';
import { closeDatabase, pool } from '../src/db.mjs';

assertRuntimeConfiguration();

try {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      migration_name text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  const sqlDirectory = path.join(serverRoot, 'sql');
  const files = (await fs.readdir(sqlDirectory)).filter((name) => name.endsWith('.sql')).sort();
  for (const filename of files) {
    const existing = await pool.query('SELECT 1 FROM schema_migrations WHERE migration_name = $1', [filename]);
    if (existing.rowCount) continue;
    const sql = await fs.readFile(path.join(sqlDirectory, filename), 'utf8');
    await pool.query(sql);
    await pool.query('INSERT INTO schema_migrations (migration_name) VALUES ($1)', [filename]);
    process.stdout.write(`Applied ${filename}\n`);
  }
} finally {
  await closeDatabase();
}
