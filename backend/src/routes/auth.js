import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware.js';
import { clearFailures, isBlocked, loginKey, recordFailure } from '../auth/rate-limit.js';
import { config } from '../config.js';
import { pool } from '../db/pool.js';

export const authRouter = Router();

const loginBody = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(72), // bcrypt ignores anything longer
});

const publicUser = (u) => ({
  id: u.id,
  username: u.username,
  full_name: u.full_name,
  role: u.role,
  hospital_id: u.hospital_id,
  department_id: u.department_id,
});

authRouter.post('/login', async (req, res) => {
  const body = loginBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'invalid_body' });

  const key = loginKey(req, body.data.username);
  if (isBlocked(key)) return res.status(429).json({ error: 'too_many_attempts' });

  // pgcrypto verifies the bcrypt hash inside the database.
  const { rows } = await pool.query(
    `SELECT id, hospital_id, department_id, role, username, full_name
       FROM users
      WHERE lower(username) = lower($1)
        AND password_hash = crypt($2, password_hash)
        AND is_active`,
    [body.data.username, body.data.password],
  );
  const user = rows[0];
  if (!user) {
    recordFailure(key);
    return res.status(401).json({ error: 'invalid_credentials' });
  }
  clearFailures(key);

  const token = jwt.sign({ hospital_id: user.hospital_id }, config.jwtSecret, {
    subject: String(user.id),
    expiresIn: config.jwtExpiresIn,
  });
  res.json({ token, user: publicUser(user) });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});
