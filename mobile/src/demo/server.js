// Offline demo only: answers the app's API calls from data kept on the device.
// It is a simplified copy of the rules in backend/, used when the app is built
// with EXPO_PUBLIC_DEMO=1. It is not a security boundary.
import AsyncStorage from '@react-native-async-storage/async-storage';
import seed from './seed.json';

const KEY = 'demo_state';
export const PASSWORD = '1959';

// Extra accounts for the person trying the demo. Nurses and heads are all in
// the first department so that they see each other's requests.
const extraUsers = [
  ['101', 'Aghapy', 'requester'],
  ['102', 'Goopa', 'approver'],
  ['103', 'Marim', 'approver'],
  ['104', 'Booda', 'manager'],
  ['105', 'Goopy', 'manager'],
  ['106', 'admin', 'admin'],
];

function addExtraUsers() {
  const department = state.departments[0].id;
  extraUsers.forEach(([id, name, role]) => {
    if (byId(state.users, id)) return;
    state.users.push({
      id,
      username: name,
      full_name: name,
      is_active: true,
      role,
      hospital_id: state.users[0].hospital_id,
      department_id: role === 'requester' || role === 'approver' ? department : null,
    });
  });
}
const DAY = 86400000;

export class DemoError extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    this.status = status;
  }
}
const fail = (code, status = 400) => {
  throw new DemoError(code, status);
};

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// Moves the snapshot forward by whole days so that "the last 14 days" stays full.
function fresh() {
  const shift = Math.max(0, Math.floor((Date.now() - Date.parse(seed.exported_at)) / DAY)) * DAY;
  const move = (value) => value && new Date(Date.parse(value) + shift).toISOString();
  const state = JSON.parse(JSON.stringify(seed));
  state.requests.forEach((r) => {
    r.created_at = move(r.created_at);
    r.decided_at = move(r.decided_at);
    r.fulfilled_at = move(r.fulfilled_at);
  });
  state.issues.forEach((m) => {
    m.created_at = move(m.created_at);
  });
  state.items.forEach((item) => {
    if (item.expiry_date) {
      item.expiry_date = new Date(Date.parse(item.expiry_date) + shift).toISOString().slice(0, 10);
    }
  });
  return state;
}

let state = null;
async function load() {
  if (!state) {
    const saved = await AsyncStorage.getItem(KEY);
    state = saved ? JSON.parse(saved) : fresh();
    addExtraUsers();
  }
  return state;
}
const save = () => AsyncStorage.setItem(KEY, JSON.stringify(state));

export async function resetDemo() {
  await AsyncStorage.removeItem(KEY);
  state = null;
}

const byId = (rows, id) => rows.find((row) => String(row.id) === String(id));

const withExpired = (item) => ({
  ...item,
  expired: Boolean(item.expiry_date && item.expiry_date < dayKey(new Date())),
});

function view(request) {
  const department = byId(state.departments, request.department_id);
  return {
    ...request,
    department_name_ar: department.name_ar,
    department_name_en: department.name_en,
    requested_by_name: byId(state.users, request.requested_by).full_name,
    items: state.lines
      .filter((line) => line.request_id === request.id)
      .map(({ request_id, ...line }) => {
        const item = byId(state.items, line.item_id);
        return { ...line, name_ar: item.name_ar, name_en: item.name_en, unit: item.unit };
      }),
  };
}

function visible(user) {
  if (user.role === 'requester') return state.requests.filter((r) => r.requested_by === user.id);
  if (user.role === 'approver') {
    return state.requests.filter((r) => r.department_id === user.department_id);
  }
  if (user.role === 'storekeeper') {
    return state.requests.filter((r) => ['approved', 'fulfilled', 'partially_fulfilled'].includes(r.status));
  }
  return fail('forbidden', 403);
}

function list(user, { status, limit = 50 }) {
  const first = (r) => (['pending_approval', 'approved'].includes(r.status) && r.priority === 'urgent' ? 1 : 0);
  return visible(user)
    .filter((r) => !status || r.status === status)
    .sort((a, b) => first(b) - first(a)
      || Date.parse(b.created_at) - Date.parse(a.created_at)
      || Number(b.id) - Number(a.id))
    .slice(0, Number(limit))
    .map(view);
}

function create(user, { items, priority = 'normal' }) {
  if (!items?.length) fail('invalid_body');
  items.forEach((line) => {
    if (!byId(state.items, line.item_id) || !(line.qty > 0)) fail('invalid_body');
  });
  const id = String(Math.max(0, ...state.requests.map((r) => Number(r.id))) + 1);
  const request = {
    id,
    department_id: user.department_id,
    requested_by: user.id,
    status: 'pending_approval',
    priority,
    rejection_reason: null,
    created_at: new Date().toISOString(),
    decided_at: null,
    fulfilled_at: null,
  };
  state.requests.push(request);
  items.forEach((line) => state.lines.push({
    request_id: id,
    item_id: String(line.item_id),
    qty_requested: line.qty,
    qty_fulfilled: 0,
    shortage: false,
  }));
  return request;
}

function fulfil(request, lines) {
  const requested = state.lines.filter((line) => line.request_id === request.id);
  const given = new Map(lines.map((l) => [String(l.item_id), l.qty_fulfilled]));
  // check everything first, so that a refused request changes nothing
  requested.forEach((line) => {
    const qty = given.get(line.item_id);
    if (!(qty >= 0)) fail('invalid_body');
    if (qty > line.qty_requested) fail('qty_exceeds_requested');
    if (qty > byId(state.items, line.item_id).stock_qty) fail('insufficient_stock', 409);
  });
  const now = new Date().toISOString();
  let short = false;
  requested.forEach((line) => {
    const qty = given.get(line.item_id);
    line.qty_fulfilled = qty;
    line.shortage = qty < line.qty_requested;
    short ||= line.shortage;
    byId(state.items, line.item_id).stock_qty -= qty;
    if (qty > 0) state.issues.push({ item_id: line.item_id, qty, created_at: now });
  });
  request.status = short ? 'partially_fulfilled' : 'fulfilled';
  request.fulfilled_at = now;
}

function act(user, id, action, body) {
  const rules = {
    cancel: ['requester', 'pending_approval'],
    approve: ['approver', 'pending_approval'],
    reject: ['approver', 'pending_approval'],
    fulfill: ['storekeeper', 'approved'],
  };
  const [role, from] = rules[action];
  if (user.role !== role) fail('forbidden', 403);
  const request = byId(visible(user), id) ?? fail('not_found', 404);
  if (request.status !== from) fail('invalid_status', 409);
  if (action === 'cancel') request.status = 'cancelled';
  if (action === 'approve' || action === 'reject') {
    if (action === 'reject' && !body?.reason?.trim()) fail('invalid_body');
    request.status = action === 'approve' ? 'approved' : 'rejected';
    request.rejection_reason = action === 'reject' ? body.reason.trim() : null;
    request.decided_at = new Date().toISOString();
  }
  if (action === 'fulfill') fulfil(request, body.items);
  return request;
}

function receive(user, id, { qty, expiry_date }) {
  if (user.role !== 'storekeeper') fail('forbidden', 403);
  const item = byId(state.items, id) ?? fail('not_found', 404);
  const validDate = !expiry_date
    || (/^\d{4}-\d{2}-\d{2}$/.test(expiry_date) && !Number.isNaN(Date.parse(expiry_date)));
  if (!(qty > 0) || !validDate) fail('invalid_body');
  // one expiry date per item: keep the earliest still in stock
  if (item.stock_qty === 0) item.expiry_date = expiry_date ?? null;
  else if (expiry_date && (!item.expiry_date || expiry_date < item.expiry_date)) {
    item.expiry_date = expiry_date;
  }
  item.stock_qty += qty;
  return withExpired(item);
}

function dashboard() {
  const days = 14;
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (days - 1));
  const inPeriod = (value) => value && Date.parse(value) >= since.getTime();
  const requests = state.requests.filter((r) => inPeriod(r.created_at));
  const count = (test) => requests.filter(test).length;

  const timing = (from, to, name) => {
    const values = requests
      .filter((r) => r[from] && r[to])
      .map((r) => (Date.parse(r[to]) - Date.parse(r[from])) / 60000)
      .sort((a, b) => a - b);
    if (!values.length) return { [`${name}_avg`]: null, [`${name}_median`]: null };
    const middle = (values.length - 1) / 2;
    return {
      [`${name}_avg`]: Math.round(values.reduce((a, b) => a + b, 0) / values.length),
      [`${name}_median`]: Math.round((values[Math.floor(middle)] + values[Math.ceil(middle)]) / 2),
    };
  };

  const daily = Array.from({ length: days }, (_, i) => {
    const date = new Date(since);
    date.setDate(date.getDate() + i);
    const key = dayKey(date);
    const same = (value) => dayKey(new Date(value)) === key;
    return {
      day: key,
      requests: count((r) => same(r.created_at)),
      units_issued: state.issues.filter((m) => same(m.created_at)).reduce((n, m) => n + m.qty, 0),
    };
  });

  const departments = state.departments
    .map((d) => ({
      department_id: d.id,
      name_ar: d.name_ar,
      name_en: d.name_en,
      requests: count((r) => r.department_id === d.id),
    }))
    .filter((d) => d.requests > 0)
    .sort((a, b) => b.requests - a.requests);

  const fulfilled = new Set(state.requests.filter((r) => inPeriod(r.fulfilled_at)).map((r) => r.id));
  const named = (item) => ({
    item_id: item.id, name_ar: item.name_ar, name_en: item.name_en, unit: item.unit,
  });
  const shortages = state.items
    .map((item) => {
      const short = state.lines.filter(
        (l) => l.shortage && l.item_id === item.id && fulfilled.has(l.request_id),
      );
      return {
        ...named(item),
        times: short.length,
        missing_qty: short.reduce((n, l) => n + l.qty_requested - l.qty_fulfilled, 0),
      };
    })
    .filter((s) => s.times > 0)
    .sort((a, b) => b.times - a.times);

  const lowStock = state.items
    .filter((i) => i.stock_qty < i.min_qty)
    .sort((a, b) => a.stock_qty / a.min_qty - b.stock_qty / b.min_qty)
    .map((i) => ({ ...named(i), stock_qty: i.stock_qty, min_qty: i.min_qty }));

  const today = Date.parse(dayKey(new Date()));
  const expiring = state.items
    .filter((i) => i.stock_qty > 0 && i.expiry_date)
    .map((i) => ({
      ...named(i),
      stock_qty: i.stock_qty,
      expiry_date: i.expiry_date,
      days_left: Math.round((Date.parse(i.expiry_date) - today) / DAY),
    }))
    .filter((i) => i.days_left <= 60)
    .sort((a, b) => a.days_left - b.days_left);

  return {
    days,
    summary: {
      requests: requests.length,
      urgent: count((r) => r.priority === 'urgent'),
      pending_approval: count((r) => r.status === 'pending_approval'),
      awaiting_store: count((r) => r.status === 'approved'),
      rejected: count((r) => r.status === 'rejected'),
      partially_fulfilled: count((r) => r.status === 'partially_fulfilled'),
      ...timing('created_at', 'decided_at', 'approval_min'),
      ...timing('decided_at', 'fulfilled_at', 'fulfillment_min'),
      shortage_lines: shortages.reduce((n, s) => n + s.times, 0),
    },
    daily,
    departments,
    shortages,
    low_stock: lowStock,
    expiring,
  };
}

const publicUser = ({ password, ...user }) => ({ ...user, is_active: user.is_active !== false });

// Account management, mirroring backend/src/routes/users.js.
function manageUsers(actor, { method, id, action, body }) {
  if (actor.role !== 'admin') fail('forbidden', 403);
  if (method === 'GET') {
    const users = state.users.map(publicUser)
      .sort((a, b) => a.username.toLowerCase().localeCompare(b.username.toLowerCase()));
    return { users, departments: state.departments };
  }
  const roles = ['requester', 'approver', 'storekeeper', 'manager'];
  const departmentFor = (role, departmentId) => {
    if (role !== 'requester' && role !== 'approver') return null;
    return byId(state.departments, departmentId)?.id ?? fail('department_required');
  };
  const checkPassword = (value) => {
    if (!value || value.length < 4) fail('invalid_body');
    return value;
  };

  if (!id) {
    const username = body.username?.trim() ?? '';
    if (!/^[A-Za-z0-9._-]{3,50}$/.test(username) || !body.full_name || !roles.includes(body.role)) {
      fail('invalid_body');
    }
    if (state.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      fail('username_taken', 409);
    }
    const user = {
      id: String(Math.max(...state.users.map((u) => Number(u.id))) + 1),
      username,
      full_name: body.full_name,
      role: body.role,
      department_id: departmentFor(body.role, body.department_id),
      hospital_id: actor.hospital_id,
      password: checkPassword(body.password),
      is_active: true,
    };
    state.users.push(user);
    return { user: publicUser(user) };
  }

  const user = byId(state.users, id) ?? fail('not_found', 404);
  const self = user.id === actor.id;
  if (user.role === 'admin' && !self) fail('forbidden', 403);
  if (action === 'password') {
    user.password = checkPassword(body.password);
    return { ok: true };
  }
  if (self && (body.role !== undefined || body.is_active === false)) fail('cannot_change_self');
  const role = body.role ?? user.role;
  if (body.role !== undefined && !roles.includes(role)) fail('invalid_body');
  const departmentId = body.department_id === undefined ? user.department_id : body.department_id;
  Object.assign(user, {
    department_id: departmentFor(role, departmentId),
    role,
    full_name: body.full_name ?? user.full_name,
    is_active: body.is_active ?? user.is_active !== false,
  });
  return { user: publicUser(user) };
}

// The token is just the user id: there is nothing to protect on the device.
export async function demoApi(path, { method = 'GET', body } = {}, token = null) {
  await load();
  const [route, search = ''] = path.split('?');
  const query = Object.fromEntries(search.split('&').filter(Boolean).map((p) => p.split('=')));

  if (route === '/auth/login') {
    const user = state.users.find((u) => u.username.toLowerCase() === body.username.toLowerCase());
    if (!user || user.is_active === false || body.password !== (user.password ?? PASSWORD)) {
      fail('invalid_credentials', 401);
    }
    return { token: `demo:${user.id}`, user: publicUser(user) };
  }
  const user = byId(state.users, token?.replace('demo:', ''));
  if (!user || user.is_active === false) fail('unauthorized', 401);
  const [, resource, id, action] = route.split('/');

  if (route === '/auth/me') return { user: publicUser(user) };
  if (resource === 'users') {
    const result = manageUsers(user, { method, id, action, body });
    if (method !== 'GET') await save();
    return result;
  }
  if (resource === 'dashboard') {
    if (user.role !== 'manager') fail('forbidden', 403);
    return dashboard();
  }
  if (resource === 'items') {
    if (method === 'GET') {
      if (user.role === 'manager' || user.role === 'admin') fail('forbidden', 403);
      return { items: state.items.map(withExpired) };
    }
    const item = receive(user, id, body);
    await save();
    return { item };
  }
  if (resource === 'requests') {
    if (method === 'GET') return { requests: list(user, query) };
    if (!id && user.role !== 'requester') fail('forbidden', 403);
    const request = id ? act(user, id, action, body) : create(user, body);
    await save();
    return { request: view(request) };
  }
  return fail('not_found', 404);
}
