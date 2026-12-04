// Runs the API tests in a temporary schema, so existing data is never touched.
import { spawnSync } from 'node:child_process';
import pg from 'pg';

const schema = `test_${Date.now()}`;
const url = new URL(process.env.DATABASE_URL);
url.searchParams.set('options', `-c search_path=${schema},public`);
const env = { ...process.env, DATABASE_URL: url.href };

const admin = new pg.Client({ connectionString: process.env.DATABASE_URL });
await admin.connect();
await admin.query(`CREATE SCHEMA ${schema}`);
try {
  for (const args of [['src/db/migrate.js'], ['src/db/seed.js'], ['--test', '--test-concurrency=1', 'test/api.test.js', 'test/users.test.js']]) {
    const { status } = spawnSync(process.execPath, args, { env, stdio: 'inherit' });
    if (status !== 0) {
      process.exitCode = 1;
      break;
    }
  }
} finally {
  await admin.query(`DROP SCHEMA ${schema} CASCADE`);
  await admin.end();
}
