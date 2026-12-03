import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { pool } from '../db/pool.js';
import { withTransaction } from '../db/tx.js';
import { HttpError, id, parse } from '../http.js';

export const itemsRouter = Router();
itemsRouter.use(requireAuth);

// expiry_date is returned as text so that time zones cannot shift the day.
const columns = `id, sku, name_ar, name_en, unit, stock_qty, min_qty,
                 expiry_date::text AS expiry_date,
                 coalesce(expiry_date < current_date, false) AS expired`;

const receiveBody = z.object({
  qty: z.number().int().positive().max(100000),
  expiry_date: z.iso.date().optional(),
  note: z.string().trim().max(500).optional(),
});

itemsRouter.get('/', requireRole('requester', 'approver', 'storekeeper'), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${columns} FROM items WHERE hospital_id = $1 AND is_active ORDER BY name_en`,
    [req.user.hospital_id],
  );
  res.json({ items: rows });
});

itemsRouter.post('/:id/receive', requireRole('storekeeper'), async (req, res) => {
  const itemId = parse(id, req.params.id);
  const { qty, expiry_date, note } = parse(receiveBody, req.body);

  const item = await withTransaction(async (db) => {
    const { rows } = await db.query(
      `SELECT stock_qty FROM items
        WHERE hospital_id = $1 AND id = $2 AND is_active FOR UPDATE`,
      [req.user.hospital_id, itemId],
    );
    if (!rows[0]) throw new HttpError(404, 'not_found');
    const balance = rows[0].stock_qty + qty;

    // One expiry date per item (no batches in v0): keep the earliest date still
    // in stock; an empty shelf takes the date of the new delivery.
    const updated = await db.query(
      `UPDATE items
          SET stock_qty = $3,
              expiry_date = CASE WHEN stock_qty = 0 THEN $4::date
                                 ELSE LEAST(expiry_date, $4::date) END,
              updated_at = now()
        WHERE hospital_id = $1 AND id = $2
        RETURNING ${columns}`,
      [req.user.hospital_id, itemId, balance, expiry_date ?? null],
    );
    await db.query(
      `INSERT INTO stock_movements (hospital_id, item_id, movement_type, qty_change,
                                    balance_after, created_by, note)
       VALUES ($1, $2, 'receive', $3, $4, $5, $6)`,
      [req.user.hospital_id, itemId, qty, balance, req.user.id, note ?? null],
    );
    return updated.rows[0];
  });

  res.status(201).json({ item });
});
