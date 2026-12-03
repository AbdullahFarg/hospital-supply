import { readFile } from 'node:fs/promises';
import { pool } from './pool.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Demo seed must not run in production');
}

try {
  const sql = await readFile(new URL('../../seeds/demo.sql', import.meta.url), 'utf8');
  await pool.query(sql); // a single DO block, so it is atomic
  console.log('demo data inserted');
} finally {
  await pool.end();
}
