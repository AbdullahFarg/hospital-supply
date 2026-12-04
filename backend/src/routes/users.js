// Account management. Admins only, and only inside their own hospital.
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { pool } from '../db/pool.js';
import { withTransaction } from '../db/tx.js';
import { HttpError, id, parse } from '../http.js';

export const usersRouter = Router();
usersRouter.use(requireAuth, requireRole('admin'));

// Admin accounts are not created or edited here (see src/db/create-admin.js).
const role = z.enum(['requester', 'approver', 'storekeeper', 'manager']);
const needsDepartment = (r) => r === 'requester' || r === 'approver';

const fullName = z.string().trim().min(1).max(100);
const password = z.string().min(8).max(72); // bcrypt ignores anything longer
const createBody = z.object({
  username: z.string().trim().regex(/^[A-Za-z0-9._-]{3,50}$/),
  full_name: fullName,
  role,
  department_id: id.nullish(),
  password,
});
const updateBody = z.object({
  full_name: fullName.optional(),
  role: role.optional(),
  department_id: id.nullish(),
  is_active: z.boolean().optional(),
});
const passwordBody = z.object({ password });

const columns = 'id, username, full_name, role, department_id, is_active';

async function departmentFor(db, hospital, userRole, departmentId) {
  if (!needsDepartment(userRole)) return null;
  if (!departmentId) throw new HttpError(400, 'department_required');
  const { rows } = await db.query(
    'SELECT id FROM departments WHERE hospital_id = $1 AND id = $2',
    [hospital, departmentId],
  );
  if (!rows[0]) throw new HttpError(400, 'unknown_department');
  return rows[0].id;
}

async function lockUser(db, hospital, userId) {
  const { rows } = await db.query(
    `SELECT ${columns} FROM users WHERE hospital_id = $1 AND id = $2 FOR UPDATE`,
    [hospital, userId],
  );
  if (!rows[0]) throw new HttpError(404, 'not_found');
  return rows[0];
}

const addEvent = (db, actor, userId, action, changes = {}) => db.query(
  `INSERT INTO user_events (hospital_id, user_id, actor_id, action, changes)
   VALUES ($1, $2, $3, $4, $5)`,
  [actor.hospital_id, userId, actor.id, action, JSON.stringify(changes)],
);

usersRouter.get('/', async (req, res) => {
  const hospital = [req.user.hospital_id];
  const [users, departments] = await Promise.all([
    pool.query(`SELECT ${columns} FROM users WHERE hospital_id = $1 ORDER BY lower(username)`, hospital),
    pool.query('SELECT id, name_ar, name_en FROM departments WHERE hospital_id = $1 ORDER BY id', hospital),
  ]);
  res.json({ users: users.rows, departments: departments.rows });
});

usersRouter.post('/', async (req, res) => {
  const body = parse(createBody, req.body);
  const hospital = req.user.hospital_id;
  const user = await withTransaction(async (db) => {
    const department = await departmentFor(db, hospital, body.role, body.department_id);
    // usernames are unique across hospitals, because login has no hospital field
    const { rows } = await db.query(
      `INSERT INTO users (hospital_id, department_id, username, password_hash, full_name, role)
       VALUES ($1, $2, $3, crypt($4, gen_salt('bf', 10)), $5, $6)
       ON CONFLICT DO NOTHING
       RETURNING ${columns}`,
      [hospital, department, body.username, body.password, body.full_name, body.role],
    );
    if (!rows[0]) throw new HttpError(409, 'username_taken');
    await addEvent(db, req.user, rows[0].id, 'created', {
      role: body.role, department_id: department,
    });
    return rows[0];
  });
  res.status(201).json({ user });
});

usersRouter.patch('/:id', async (req, res) => {
  const userId = parse(id, req.params.id);
  const body = parse(updateBody, req.body);
  const hospital = req.user.hospital_id;

  const user = await withTransaction(async (db) => {
    const before = await lockUser(db, hospital, userId);
    const self = before.id === req.user.id;
    if (before.role === 'admin' && !self) throw new HttpError(403, 'forbidden');
    if (self && (body.role !== undefined || body.is_active === false)) {
      throw new HttpError(400, 'cannot_change_self');
    }

    const nextRole = body.role ?? before.role;
    const department = await departmentFor(
      db, hospital, nextRole,
      body.department_id === undefined ? before.department_id : body.department_id,
    );
    const next = {
      full_name: body.full_name ?? before.full_name,
      role: nextRole,
      department_id: department,
      is_active: body.is_active ?? before.is_active,
    };
    const changes = Object.fromEntries(
      Object.keys(next)
        .filter((key) => next[key] !== before[key])
        .map((key) => [key, [before[key], next[key]]]),
    );
    if (Object.keys(changes).length === 0) return before;

    // Requests keep the department they were raised in, so history and
    // dashboard figures do not move with the person.
    const { rows } = await db.query(
      `UPDATE users SET full_name = $3, role = $4, department_id = $5, is_active = $6
        WHERE hospital_id = $1 AND id = $2
        RETURNING ${columns}`,
      [hospital, userId, next.full_name, next.role, next.department_id, next.is_active],
    );
    await addEvent(db, req.user, userId, 'updated', changes);
    return rows[0];
  });
  res.json({ user });
});

usersRouter.post('/:id/password', async (req, res) => {
  const userId = parse(id, req.params.id);
  const body = parse(passwordBody, req.body);
  await withTransaction(async (db) => {
    const user = await lockUser(db, req.user.hospital_id, userId);
    if (user.role === 'admin' && user.id !== req.user.id) throw new HttpError(403, 'forbidden');
    await db.query(
      `UPDATE users SET password_hash = crypt($3, gen_salt('bf', 10))
        WHERE hospital_id = $1 AND id = $2`,
      [req.user.hospital_id, userId, body.password],
    );
    await addEvent(db, req.user, userId, 'password_reset');
  });
  res.json({ ok: true });
});
