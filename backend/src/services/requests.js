// Every query here is scoped by user.hospital_id, which comes from the database
// via the token, never from the client.
import { pool } from '../db/pool.js';
import { withTransaction } from '../db/tx.js';
import { HttpError } from '../http.js';

// Which requests a user may see. A request outside this scope is reported as
// not found, so ids from other departments or hospitals reveal nothing.
function scope(user) {
  const params = [user.hospital_id];
  let where = 'r.hospital_id = $1';
  if (user.role === 'requester') {
    params.push(user.id);
    where += ' AND r.requested_by = $2';
  } else if (user.role === 'approver') {
    params.push(user.department_id);
    where += ' AND r.department_id = $2';
  } else if (user.role === 'storekeeper') {
    // only what reached the store
    where += ` AND r.status IN ('approved', 'fulfilled', 'partially_fulfilled')`;
  } else {
    throw new HttpError(403, 'forbidden');
  }
  return { where, params };
}

async function withLines(db, user, requests) {
  if (requests.length === 0) return requests;
  const { rows } = await db.query(
    `SELECT ri.request_id, ri.item_id, i.name_ar, i.name_en, i.unit,
            ri.qty_requested, ri.qty_fulfilled, ri.shortage
       FROM request_items ri
       JOIN items i ON i.hospital_id = ri.hospital_id AND i.id = ri.item_id
      WHERE ri.hospital_id = $1 AND ri.request_id = ANY($2)
      ORDER BY ri.id`,
    [user.hospital_id, requests.map((r) => r.id)],
  );
  const { rows: names } = await db.query(
    `SELECT r.id, d.name_ar AS department_name_ar, d.name_en AS department_name_en,
            u.full_name AS requested_by_name
       FROM requests r
       JOIN departments d ON d.hospital_id = r.hospital_id AND d.id = r.department_id
       JOIN users u ON u.hospital_id = r.hospital_id AND u.id = r.requested_by
      WHERE r.hospital_id = $1 AND r.id = ANY($2)`,
    [user.hospital_id, requests.map((r) => r.id)],
  );
  return requests.map((r) => ({
    ...r,
    ...names.find((n) => n.id === r.id),
    items: rows.filter((l) => l.request_id === r.id).map(({ request_id, ...line }) => line),
  }));
}

export async function listRequests(user, { status, limit }) {
  const { where, params } = scope(user);
  params.push(status ?? null, limit);
  const n = params.length;
  const { rows } = await pool.query(
    `SELECT r.* FROM requests r
      WHERE ${where} AND ($${n - 1}::text IS NULL OR r.status = $${n - 1})
      ORDER BY (r.status IN ('pending_approval', 'approved') AND r.priority = 'urgent') DESC,
               r.created_at DESC, r.id DESC
      LIMIT $${n}`,
    params,
  );
  return withLines(pool, user, rows);
}

async function selectRequest(db, user, requestId, lock = '') {
  const { where, params } = scope(user);
  params.push(requestId);
  const { rows } = await db.query(
    `SELECT r.* FROM requests r WHERE ${where} AND r.id = $${params.length} ${lock}`,
    params,
  );
  if (!rows[0]) throw new HttpError(404, 'not_found');
  return rows[0];
}

export async function getRequest(user, requestId, db = pool) {
  const request = await selectRequest(db, user, requestId);
  return (await withLines(db, user, [request]))[0];
}

// Locks the request row so two people cannot act on it at the same time.
async function lockRequest(db, user, requestId, expectedStatus) {
  const request = await selectRequest(db, user, requestId, 'FOR UPDATE');
  if (request.status !== expectedStatus) throw new HttpError(409, 'invalid_status');
  return request;
}

function addEvent(db, user, requestId, from, to, note = null) {
  return db.query(
    `INSERT INTO request_events (hospital_id, request_id, actor_id, from_status, to_status, note)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [user.hospital_id, requestId, user.id, from, to, note],
  );
}

export function createRequest(user, { items, priority, note }) {
  return withTransaction(async (db) => {
    const found = await db.query(
      'SELECT id FROM items WHERE hospital_id = $1 AND id = ANY($2) AND is_active',
      [user.hospital_id, items.map((l) => l.item_id)],
    );
    if (found.rows.length !== items.length) throw new HttpError(400, 'unknown_item');

    const { rows } = await db.query(
      `INSERT INTO requests (hospital_id, department_id, requested_by, priority, note)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [user.hospital_id, user.department_id, user.id, priority, note ?? null],
    );
    const requestId = rows[0].id;
    for (const line of items) {
      await db.query(
        `INSERT INTO request_items (hospital_id, request_id, item_id, qty_requested)
         VALUES ($1, $2, $3, $4)`,
        [user.hospital_id, requestId, line.item_id, line.qty],
      );
    }
    await addEvent(db, user, requestId, null, 'pending_approval');
    return getRequest(user, requestId, db);
  });
}

export function cancelRequest(user, requestId) {
  return withTransaction(async (db) => {
    const request = await lockRequest(db, user, requestId, 'pending_approval');
    await db.query(
      `UPDATE requests SET status = 'cancelled', cancelled_at = now(), updated_at = now()
        WHERE hospital_id = $1 AND id = $2`,
      [user.hospital_id, request.id],
    );
    await addEvent(db, user, request.id, request.status, 'cancelled');
    return getRequest(user, request.id, db);
  });
}

export function decideRequest(user, requestId, status, reason = null) {
  return withTransaction(async (db) => {
    const request = await lockRequest(db, user, requestId, 'pending_approval');
    await db.query(
      `UPDATE requests
          SET status = $3, decided_by = $4, decided_at = now(), rejection_reason = $5,
              updated_at = now()
        WHERE hospital_id = $1 AND id = $2`,
      [user.hospital_id, request.id, status, user.id, reason],
    );
    await addEvent(db, user, request.id, request.status, status, reason);
    // a rejected request stays visible to the approver who rejected it
    return getRequest(user, request.id, db);
  });
}

// `lines` must state a quantity (0 or more) for every item in the request.
export function fulfillRequest(user, requestId, lines) {
  return withTransaction(async (db) => {
    const request = await lockRequest(db, user, requestId, 'approved');
    const { rows: requested } = await db.query(
      `SELECT id, item_id, qty_requested FROM request_items
        WHERE hospital_id = $1 AND request_id = $2
        ORDER BY item_id`, // same lock order everywhere, to avoid deadlocks
      [user.hospital_id, request.id],
    );
    const given = new Map(lines.map((l) => [String(l.item_id), l.qty_fulfilled]));
    if (given.size !== requested.length || requested.some((l) => !given.has(l.item_id))) {
      throw new HttpError(400, 'items_mismatch');
    }

    let anyShort = false;
    for (const line of requested) {
      const qty = given.get(line.item_id);
      if (qty > line.qty_requested) throw new HttpError(400, 'qty_exceeds_requested');
      const short = qty < line.qty_requested;
      anyShort ||= short;

      const { rows } = await db.query(
        'SELECT stock_qty FROM items WHERE hospital_id = $1 AND id = $2 FOR UPDATE',
        [user.hospital_id, line.item_id],
      );
      const balance = rows[0].stock_qty - qty;
      if (balance < 0) {
        throw new HttpError(409, 'insufficient_stock', { item_id: line.item_id });
      }

      await db.query(
        `UPDATE request_items SET qty_fulfilled = $3, shortage = $4
          WHERE hospital_id = $1 AND id = $2`,
        [user.hospital_id, line.id, qty, short],
      );
      if (qty === 0) continue;
      await db.query(
        'UPDATE items SET stock_qty = $3, updated_at = now() WHERE hospital_id = $1 AND id = $2',
        [user.hospital_id, line.item_id, balance],
      );
      await db.query(
        `INSERT INTO stock_movements (hospital_id, item_id, movement_type, qty_change,
                                      balance_after, request_id, created_by)
         VALUES ($1, $2, 'issue', $3, $4, $5, $6)`,
        [user.hospital_id, line.item_id, -qty, balance, request.id, user.id],
      );
    }

    const status = anyShort ? 'partially_fulfilled' : 'fulfilled';
    await db.query(
      `UPDATE requests
          SET status = $3, fulfilled_by = $4, fulfilled_at = now(), updated_at = now()
        WHERE hospital_id = $1 AND id = $2`,
      [user.hospital_id, request.id, status, user.id],
    );
    await addEvent(db, user, request.id, request.status, status);
    return getRequest(user, request.id, db);
  });
}
