import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { pool } from '../db/pool.js';
import { parse } from '../http.js';

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth, requireRole('manager'));

const query = z.object({
  days: z.coerce.number().int().min(1).max(90).default(14),
  expiry_days: z.coerce.number().int().min(1).max(365).default(60),
});

// The period is the last `days` calendar days, today included, in the
// hospital's own time zone.
const period = `
  WITH h AS (SELECT id, timezone, (now() AT TIME ZONE timezone)::date AS today
               FROM hospitals WHERE id = $1),
       p AS (SELECT h.*, h.today - ($2::int - 1) AS first_day,
                    (h.today - ($2::int - 1))::timestamp AT TIME ZONE h.timezone AS since
               FROM h)`;

const minutes = (from, to) => `extract(epoch FROM (r.${to} - r.${from})) / 60`;

dashboardRouter.get('/', async (req, res) => {
  const { days, expiry_days } = parse(query, req.query);
  const hospital = req.user.hospital_id;
  const run = async (sql, params = [hospital, days]) => (await pool.query(sql, params)).rows;

  const timing = (from, to, name) => `
    round(avg(${minutes(from, to)}) FILTER (WHERE r.${to} IS NOT NULL))::int AS ${name}_avg,
    round((percentile_cont(0.5) WITHIN GROUP (ORDER BY ${minutes(from, to)})
           FILTER (WHERE r.${to} IS NOT NULL))::numeric)::int AS ${name}_median`;

  const [summary, daily, departments, shortages, lowStock, expiring] = await Promise.all([
    run(`${period}
      SELECT count(*)::int AS requests,
             count(*) FILTER (WHERE r.priority = 'urgent')::int AS urgent,
             count(*) FILTER (WHERE r.status = 'pending_approval')::int AS pending_approval,
             count(*) FILTER (WHERE r.status = 'approved')::int AS awaiting_store,
             count(*) FILTER (WHERE r.status = 'rejected')::int AS rejected,
             count(*) FILTER (WHERE r.status = 'partially_fulfilled')::int AS partially_fulfilled,
             ${timing('created_at', 'decided_at', 'approval_min')},
             ${timing('decided_at', 'fulfilled_at', 'fulfillment_min')}
        FROM p JOIN requests r ON r.hospital_id = p.id AND r.created_at >= p.since`),
    // one row per day, including days with nothing
    run(`${period}
      SELECT d::date::text AS day,
             (SELECT count(*)::int FROM requests r
               WHERE r.hospital_id = p.id
                 AND (r.created_at AT TIME ZONE p.timezone)::date = d::date) AS requests,
             (SELECT coalesce(-sum(m.qty_change), 0)::int FROM stock_movements m
               WHERE m.hospital_id = p.id AND m.movement_type = 'issue'
                 AND (m.created_at AT TIME ZONE p.timezone)::date = d::date) AS units_issued
        FROM p, generate_series(p.first_day, p.today, interval '1 day') AS d
       ORDER BY d`),
    run(`${period}
      SELECT dep.id AS department_id, dep.name_ar, dep.name_en, count(*)::int AS requests
        FROM p
        JOIN requests r ON r.hospital_id = p.id AND r.created_at >= p.since
        JOIN departments dep ON dep.hospital_id = r.hospital_id AND dep.id = r.department_id
       GROUP BY dep.id
       ORDER BY requests DESC, dep.id`),
    run(`${period}
      SELECT i.id AS item_id, i.name_ar, i.name_en, i.unit, count(*)::int AS times,
             sum(ri.qty_requested - ri.qty_fulfilled)::int AS missing_qty
        FROM p
        JOIN requests r ON r.hospital_id = p.id AND r.fulfilled_at >= p.since
        JOIN request_items ri ON ri.hospital_id = r.hospital_id AND ri.request_id = r.id
                             AND ri.shortage
        JOIN items i ON i.hospital_id = ri.hospital_id AND i.id = ri.item_id
       GROUP BY i.id
       ORDER BY times DESC, i.id`),
    run(
      `SELECT id AS item_id, name_ar, name_en, unit, stock_qty, min_qty
         FROM items
        WHERE hospital_id = $1 AND is_active AND stock_qty < min_qty
        ORDER BY stock_qty::numeric / min_qty, id`,
      [hospital],
    ),
    run(
      `SELECT i.id AS item_id, i.name_ar, i.name_en, i.unit, i.stock_qty,
              i.expiry_date::text AS expiry_date,
              i.expiry_date - (now() AT TIME ZONE h.timezone)::date AS days_left
         FROM items i JOIN hospitals h ON h.id = i.hospital_id
        WHERE i.hospital_id = $1 AND i.is_active AND i.stock_qty > 0
          AND i.expiry_date <= (now() AT TIME ZONE h.timezone)::date + $2::int
        ORDER BY i.expiry_date, i.id`,
      [hospital, expiry_days],
    ),
  ]);

  res.json({
    days,
    summary: { ...summary[0], shortage_lines: shortages.reduce((n, s) => n + s.times, 0) },
    daily,
    departments,
    shortages,
    low_stock: lowStock,
    expiring,
  });
});
