import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { app } from '../src/app.js';
import { pool } from '../src/db/pool.js';

let server;
let base;
const tokens = {};

async function call(user, method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(user && { authorization: `Bearer ${tokens[user]}` }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

before(async () => {
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
  const users = ['nurse.er', 'nurse.icu', 'head.er', 'head.icu', 'store', 'manager',
    'b.head.er', 'b.store', 'b.nurse.er'];
  for (const username of users) {
    const res = await call(null, 'POST', '/auth/login', { username, password: 'demo1234' });
    tokens[username] = res.body.token;
  }
});

after(async () => {
  server.close();
  await pool.end();
});

const items = async (user = 'store') => (await call(user, 'GET', '/items')).body.items;

async function newRequest(qty = 2) {
  const [a, b] = await items('nurse.er');
  const res = await call('nurse.er', 'POST', '/requests', {
    items: [{ item_id: a.id, qty }, { item_id: b.id, qty }],
  });
  assert.equal(res.status, 201);
  return res.body.request;
}

const lines = (request, qty) => ({
  items: request.items.map((l, i) => ({ item_id: l.item_id, qty_fulfilled: qty[i] })),
});

test('full cycle: request, approve, partial fulfilment, stock and audit', async () => {
  const request = await newRequest(3);
  const path = `/requests/${request.id}`;
  const start = await items();

  assert.equal((await call('head.er', 'POST', `${path}/approve`)).body.request.status, 'approved');
  const done = await call('store', 'POST', `${path}/fulfill`, lines(request, [3, 1]));
  assert.equal(done.body.request.status, 'partially_fulfilled');
  assert.deepEqual(done.body.request.items.map((l) => l.shortage), [false, true]);

  const end = await items();
  const stock = (list, itemId) => list.find((i) => i.id === itemId).stock_qty;
  assert.deepEqual(
    request.items.map((l) => stock(start, l.item_id) - stock(end, l.item_id)),
    [3, 1],
  );

  const events = await pool.query(
    'SELECT to_status FROM request_events WHERE request_id = $1 ORDER BY id', [request.id]);
  assert.deepEqual(events.rows.map((e) => e.to_status),
    ['pending_approval', 'approved', 'partially_fulfilled']);
  const moves = await pool.query(
    'SELECT count(*)::int AS n FROM stock_movements WHERE request_id = $1', [request.id]);
  assert.equal(moves.rows[0].n, 2);

  assert.equal((await call('store', 'POST', `${path}/fulfill`, lines(request, [0, 0]))).status, 409);
});

test('reject needs a reason; cancel only while pending', async () => {
  const a = await newRequest();
  assert.equal((await call('head.er', 'POST', `/requests/${a.id}/reject`, {})).status, 400);
  const rejected = await call('head.er', 'POST', `/requests/${a.id}/reject`, { reason: 'x' });
  assert.equal(rejected.body.request.status, 'rejected');
  assert.equal((await call('nurse.er', 'POST', `/requests/${a.id}/cancel`)).status, 409);

  const b = await newRequest();
  const cancelled = await call('nurse.er', 'POST', `/requests/${b.id}/cancel`);
  assert.equal(cancelled.body.request.status, 'cancelled');
});

test('roles, departments and hospitals are isolated', async () => {
  const request = await newRequest();
  const path = `/requests/${request.id}`;

  assert.equal((await call(null, 'GET', path)).status, 401);
  assert.equal((await call('manager', 'GET', '/requests')).status, 403);
  assert.equal((await call('nurse.er', 'POST', `${path}/approve`)).status, 403);
  for (const other of ['nurse.icu', 'head.icu', 'b.head.er', 'b.nurse.er']) {
    assert.equal((await call(other, 'GET', path)).status, 404, other);
  }
  assert.equal((await call('head.icu', 'POST', `${path}/approve`)).status, 404);
  assert.equal((await call('b.head.er', 'POST', `${path}/approve`)).status, 404);
  assert.equal((await call('store', 'GET', path)).status, 404); // not approved yet

  await call('head.er', 'POST', `${path}/approve`);
  const stolen = await call('b.store', 'POST', `${path}/fulfill`, lines(request, [1, 1]));
  assert.equal(stolen.status, 404);

  const [mine] = await items();
  const foreign = await call('b.nurse.er', 'POST', '/requests',
    { items: [{ item_id: mine.id, qty: 1 }] });
  assert.equal(foreign.body.error, 'unknown_item');
  assert.equal(
    (await call('b.store', 'POST', `/items/${mine.id}/receive`, { qty: 1 })).status, 404);
});

test('insufficient stock rolls the whole fulfilment back', async () => {
  const request = await newRequest(100000);
  await call('head.er', 'POST', `/requests/${request.id}/approve`);
  const start = await items();
  // fulfil both lines: one possible, one far beyond stock
  const res = await call('store', 'POST', `/requests/${request.id}/fulfill`,
    lines(request, [1, 100000]));
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'insufficient_stock');
  assert.deepEqual(await items(), start);
});

test('dashboard: manager only, per hospital, consistent numbers', async () => {
  assert.equal((await call('store', 'GET', '/dashboard')).status, 403);
  const res = await call('manager', 'GET', '/dashboard?days=14');
  assert.equal(res.status, 200);
  const { summary, daily, departments, shortages, low_stock, expiring } = res.body;
  const { rows } = await pool.query(
    "SELECT count(*)::int AS n FROM requests r JOIN users u ON u.id = r.requested_by "
    + "WHERE u.username = ANY($1)",
    [['nurse.er', 'nurse.icu', 'nurse.surgery', 'nurse.inward']]);
  assert.equal(daily.length, 14);
  assert.ok(summary.requests > 0 && summary.requests <= rows[0].n);
  assert.equal(departments.reduce((n, d) => n + d.requests, 0), summary.requests);
  assert.equal(daily.reduce((n, d) => n + d.requests, 0), summary.requests);
  assert.equal(shortages.reduce((n, s) => n + s.times, 0), summary.shortage_lines);
  assert.ok(summary.approval_min_median > 0 && summary.fulfillment_min_median > 0);
  assert.ok(low_stock.every((i) => i.stock_qty < i.min_qty));
  assert.ok(expiring.every((i) => i.days_left <= 60));
});

test('repeated wrong passwords are blocked', async () => {
  const attempt = () => call(null, 'POST', '/auth/login', { username: 'head.surgery', password: 'no' });
  for (let i = 0; i < 5; i++) assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 429);
});

test('receiving stock adds quantity; only the storekeeper may do it', async () => {
  const [item] = await items();
  const res = await call('store', 'POST', `/items/${item.id}/receive`, { qty: 10 });
  assert.equal(res.status, 201);
  assert.equal(res.body.item.stock_qty, item.stock_qty + 10);
  assert.equal(res.body.item.expiry_date, item.expiry_date);
  assert.equal(
    (await call('nurse.er', 'POST', `/items/${item.id}/receive`, { qty: 1 })).status, 403);
});
