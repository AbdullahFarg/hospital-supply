import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { app } from '../src/app.js';
import { pool } from '../src/db/pool.js';

let server;
let base;

async function call(token, method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
const login = (username, password = 'demo1234') =>
  call(null, 'POST', '/auth/login', { username, password });
const tokenOf = async (username, password) => (await login(username, password)).body.token;

before(() => {
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
});
after(async () => {
  server.close();
  await pool.end();
});

test('only an admin manages users, and only in their hospital', async () => {
  for (const username of ['nurse.er', 'head.er', 'store', 'manager']) {
    assert.equal((await call(await tokenOf(username), 'GET', '/users')).status, 403);
  }
  const admin = await tokenOf('admin');
  const other = await tokenOf('b.admin');
  const { users, departments } = (await call(admin, 'GET', '/users')).body;
  assert.ok(users.every((u) => !u.username.startsWith('b.') && !('password_hash' in u)));
  const nurse = users.find((u) => u.username === 'nurse.er');

  assert.equal((await call(other, 'PATCH', `/users/${nurse.id}`, { full_name: 'x' })).status, 404);
  assert.equal((await call(other, 'POST', `/users/${nurse.id}/password`, { password: 'abcdefgh' })).status, 404);
  const foreign = await call(other, 'POST', '/users', {
    username: 'b.new', full_name: 'x', role: 'requester', department_id: departments[0].id, password: 'abcdefgh',
  });
  assert.equal(foreign.body.error, 'unknown_department');
});

test('create, move, change role, reset password, deactivate, with an audit trail', async () => {
  const admin = await tokenOf('admin');
  const { departments } = (await call(admin, 'GET', '/users')).body;
  const [er, icu] = departments;
  const account = {
    username: 'New.Nurse', full_name: 'New Nurse', role: 'requester', password: 'first-pass',
  };

  assert.equal((await call(admin, 'POST', '/users', account)).body.error, 'department_required');
  assert.equal((await call(admin, 'POST', '/users', { ...account, role: 'admin' })).status, 400);
  const created = await call(admin, 'POST', '/users', { ...account, department_id: er.id });
  assert.equal(created.status, 201);
  const path = `/users/${created.body.user.id}`;
  const duplicate = await call(admin, 'POST', '/users', {
    ...account, username: 'new.nurse', department_id: er.id,
  });
  assert.equal(duplicate.body.error, 'username_taken');

  // a request stays in the department it was raised in
  const nurse = await tokenOf('new.nurse', 'first-pass');
  const [item] = (await call(nurse, 'GET', '/items')).body.items;
  const request = (await call(nurse, 'POST', '/requests', { items: [{ item_id: item.id, qty: 1 }] })).body.request;
  await call(admin, 'PATCH', path, { department_id: icu.id });
  const approve = await call(await tokenOf('head.er'), 'POST', `/requests/${request.id}/approve`);
  assert.equal(approve.status, 200);

  // the new role applies to an existing session; the department is dropped
  const changed = await call(admin, 'PATCH', path, { role: 'storekeeper' });
  assert.equal(changed.body.user.department_id, null);
  assert.equal((await call(nurse, 'POST', '/requests', { items: [{ item_id: item.id, qty: 1 }] })).status, 403);

  await call(admin, 'POST', `${path}/password`, { password: 'second-pass' });
  assert.equal((await login('new.nurse', 'first-pass')).status, 401);
  assert.equal((await login('new.nurse', 'second-pass')).status, 200);

  await call(admin, 'PATCH', path, { is_active: false });
  assert.equal((await call(nurse, 'GET', '/auth/me')).status, 401);
  assert.equal((await login('new.nurse', 'second-pass')).status, 401);

  const events = await pool.query(
    'SELECT action FROM user_events WHERE user_id = $1 ORDER BY id', [created.body.user.id]);
  assert.deepEqual(events.rows.map((e) => e.action),
    ['created', 'updated', 'updated', 'password_reset', 'updated']);
});

test('an admin cannot lock themselves out', async () => {
  const admin = await tokenOf('admin');
  const me = (await call(admin, 'GET', '/auth/me')).body.user;
  for (const body of [{ role: 'manager' }, { is_active: false }]) {
    assert.equal((await call(admin, 'PATCH', `/users/${me.id}`, body)).body.error, 'cannot_change_self');
  }
});
