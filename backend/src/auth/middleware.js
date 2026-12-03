import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { pool } from '../db/pool.js';

// The token only identifies the user. Role, department and hospital are read from
// the database so that deactivating a user or changing a role applies at once.
export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'unauthorized' });

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ error: 'unauthorized' });
  }

  const { rows } = await pool.query(
    `SELECT id, hospital_id, department_id, role, username, full_name
       FROM users
      WHERE id = $1 AND hospital_id = $2 AND is_active`,
    [payload.sub, payload.hospital_id],
  );
  if (!rows[0]) return res.status(401).json({ error: 'unauthorized' });

  req.user = rows[0];
  next();
}

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'forbidden' });
