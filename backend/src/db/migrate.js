import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { pool } from './pool.js';

const dir = new URL('../../migrations/', import.meta.url);

async function migrate(client) {
  // Prevents two runners from applying migrations at the same time.
  await client.query('SELECT pg_advisory_lock(727001)');
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name       text PRIMARY KEY,
      checksum   text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`);

  const { rows } = await client.query('SELECT name, checksum FROM schema_migrations');
  const applied = new Map(rows.map((r) => [r.name, r.checksum]));
  const files = (await readdir(dir)).filter((f) => /^\d{3}_.+\.sql$/.test(f)).sort();

  for (const name of files) {
    const sql = (await readFile(new URL(name, dir), 'utf8')).replace(/\r\n/g, '\n');
    const checksum = createHash('sha256').update(sql).digest('hex');

    if (applied.has(name)) {
      if (applied.get(name) !== checksum) {
        throw new Error(`${name} was edited after being applied. Add a new migration instead.`);
      }
      continue;
    }

    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)', [
        name,
        checksum,
      ]);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
    console.log(`applied ${name}`);
  }
  console.log('migrations up to date');
}

const client = await pool.connect();
try {
  await migrate(client);
} finally {
  client.release(true); // closing the connection also releases the advisory lock
  await pool.end();
}
