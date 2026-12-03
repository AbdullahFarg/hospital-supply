import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { id, parse } from '../http.js';
import * as service from '../services/requests.js';

export const requestsRouter = Router();
requestsRouter.use(requireAuth);

const unique = (lines) => new Set(lines.map((l) => l.item_id)).size === lines.length;
const note = z.string().trim().max(500);
const lineList = (line) => z.array(line).min(1).max(50).refine(unique);

const createBody = z.object({
  priority: z.enum(['normal', 'urgent']).default('normal'),
  note: note.optional(),
  items: lineList(z.object({ item_id: id, qty: z.number().int().positive().max(100000) })),
});
const rejectBody = z.object({ reason: note.min(1) });
const fulfillBody = z.object({
  items: lineList(
    z.object({ item_id: id, qty_fulfilled: z.number().int().min(0).max(100000) }),
  ),
});
const listQuery = z.object({
  status: z
    .enum(['pending_approval', 'approved', 'fulfilled', 'partially_fulfilled', 'rejected', 'cancelled'])
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const requestId = (req) => parse(id, req.params.id);
const viewers = requireRole('requester', 'approver', 'storekeeper');

requestsRouter.get('/', viewers, async (req, res) => {
  res.json({ requests: await service.listRequests(req.user, parse(listQuery, req.query)) });
});

requestsRouter.get('/:id', viewers, async (req, res) => {
  res.json({ request: await service.getRequest(req.user, requestId(req)) });
});

requestsRouter.post('/', requireRole('requester'), async (req, res) => {
  const request = await service.createRequest(req.user, parse(createBody, req.body));
  res.status(201).json({ request });
});

requestsRouter.post('/:id/cancel', requireRole('requester'), async (req, res) => {
  res.json({ request: await service.cancelRequest(req.user, requestId(req)) });
});

requestsRouter.post('/:id/approve', requireRole('approver'), async (req, res) => {
  res.json({ request: await service.decideRequest(req.user, requestId(req), 'approved') });
});

requestsRouter.post('/:id/reject', requireRole('approver'), async (req, res) => {
  const { reason } = parse(rejectBody, req.body);
  res.json({ request: await service.decideRequest(req.user, requestId(req), 'rejected', reason) });
});

requestsRouter.post('/:id/fulfill', requireRole('storekeeper'), async (req, res) => {
  const { items } = parse(fulfillBody, req.body);
  res.json({ request: await service.fulfillRequest(req.user, requestId(req), items) });
});
