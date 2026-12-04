// Creates an administrator account: the app cannot create the first one itself.
// Usage: npm run create-admin -- <username> [username of someone in the hospital]
// The password is read from ADMIN_PASSWORD so it does not end up in shell history.
import { pool } from './pool.js';

const [username, member = 'manager'] = process.argv.slice(2);
const password = process.env.ADMIN_PASSWORD;

try {
  if (!/^[A-Za-z0-9._-]{3,50}$/.test(username ?? '')) throw new Error('Give a username (3-50 letters or digits)');
  if (!password || password.length < 8 || password.length > 72) {
    throw new Error('Set ADMIN_PASSWORD (8-72 characters)');
  }
  const { rows } = await pool.query(
    `INSERT INTO users (hospital_id, username, password_hash, full_name, role)
     SELECT hospital_id, $1, crypt($2, gen_salt('bf', 10)), 'Administrator', 'admin'
       FROM users WHERE lower(username) = lower($3)
     ON CONFLICT DO NOTHING
     RETURNING id`,
    [username, password, member],
  );
  if (!rows[0]) throw new Error('Not created: username taken, or no such member');
  console.log(`admin ${username} created`);
} finally {
  await pool.end();
}
