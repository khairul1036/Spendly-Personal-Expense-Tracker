import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { currentMonth, dueDate, shiftMonth, today } from '../src/domain.js';
import { syncFixed } from '../src/jobs/monthlyExpense.js';
import { Balance, Category, Expense, FixedExpense, User } from '../src/models.js';
import { rollUp } from '../src/modules/summary.js';

test('Dhaka calendar boundaries and whole-paisa carry forward', () => {
  assert.equal(today(new Date('2026-12-31T18:00:00.000Z')), '2027-01-01');
  assert.equal(dueDate('2028-02', 31), '2028-02-29');
  assert.equal(dueDate('2027-02', 31), '2027-02-28');
  const months = ['2026-10', '2026-11', '2026-12'];
  const income = new Map([['2026-10', 1001]]);
  const spending = new Map([['2026-11', { fixed: 225, regular: 1000 }]]);
  const rows = rollUp(months, income, spending, [{ month: '2026-11', value: true }]);
  assert.deepEqual(rows.map(({ carried, remaining }) => [carried, remaining]), [[0, 1001], [1001, -224], [0, 0]]);
});

test('account security, CRUD, monthly snapshots, automatic deductions and reports', async (t) => {
  const dbName = 'spendly_test_' + randomUUID().replaceAll('-', '');
  const origin = 'http://localhost:5173';
  const now = today();
  const month = currentMonth();
  const priorMonth = shiftMonth(month, -1);
  const secret = 'test-' + randomUUID();
  const cronSecret = randomUUID();
  const route = '/dashboard?month=' + month;
  const standard = { method: 'POST' };

  t.after(async () => {
    try {
      if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
    }
  });
  await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017', {
    dbName, serverSelectionTimeoutMS: 5000,
  });
  await Promise.all([Balance, Category, Expense, FixedExpense, User].map((model) => model.init()));
  const server = createApp({ secret, origin, cronSecret }).listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, 'listening');

  async function request(path, { method = 'GET', cookie, body, csrf = true, requestOrigin = origin, authorization } = {}) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api' + path, {
      method,
      headers: {
        Origin: requestOrigin, ...(cookie && { Cookie: cookie }),
        ...(authorization && { Authorization: authorization }),
        ...(csrf && method !== 'GET' && { 'X-Spendly-Request': '1' }),
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return {
      status: response.status,
      cookie: response.headers.get('set-cookie'),
      cache: response.headers.get('cache-control'),
      body: response.status === 204 ? null : await response.json(),
    };
  }
  async function register(email) {
    const account = { name: 'Test User', email, password: 'spendly-test-password', confirmPassword: 'spendly-test-password' };
    const response = await request('/auth/register', { ...standard, body: account });
    assert.equal(response.status, 201);
    assert.match(response.cookie, /HttpOnly/i);
    assert.match(response.cookie, /SameSite=Lax/i);
    assert.equal(response.cache, 'no-store');
    assert.equal('password' in response.body, false);
    return { account, cookie: response.cookie.split(';')[0], userId: response.body.id };
  }
  assert.equal((await request(route)).status, 401);
  const cron = '/cron/fixed-expenses';
  assert.equal((await request(cron)).status, 401);
  assert.equal((await request(cron, { authorization: 'Bearer ' + randomUUID() })).status, 401);
  assert.equal((await request(cron, { authorization: 'Bearer ' + cronSecret })).status, 204);
  assert.equal((await request('/auth/register', { ...standard, csrf: false })).status, 403);
  assert.equal((await request('/auth/register', { ...standard, requestOrigin: 'https://other.example' })).status, 403);

  const first = await register('first@example.test');
  const second = await register('second@example.test');
  const { cookie } = first;
  const send = (path, method, body) => request(path, { method, body, cookie });
  const categories = (await request('/categories', { cookie })).body;
  assert.equal(categories.length, 9);
  const otherCategories = (await request('/categories', { cookie: second.cookie })).body;
  assert.equal(otherCategories.length, 9);
  const custom = await send('/categories', 'POST', { name: 'Subscriptions', color: '#059669' });
  assert.equal(custom.status, 201);
  const categoryId = custom.body._id;
  const balance = { amount: 100001, source: 'Salary', date: now, note: '' };
  const regular = { title: 'Lunch [1]', amount: 2003, date: now, categoryId, paymentMethod: 'bKash' };
  const added = await send('/balances', 'POST', balance);
  assert.equal(added.status, 201);
  assert.equal((await send('/balances', 'POST', { ...balance, amount: 1.2 })).status, 400);
  assert.equal((await send('/balances/' + added.body._id, 'PATCH', { ...balance, amount: 100002 })).body.amount, 100002);
  const past = await send('/balances', 'POST', { ...balance, amount: 600, date: priorMonth + '-01' });
  assert.equal(past.status, 201);
  assert.equal((await request('/balances/' + added.body._id, { method: 'DELETE', cookie: second.cookie })).status, 404);
  assert.equal((await send('/expenses', 'POST', { ...regular, categoryId: otherCategories[0]._id })).status, 404);

  const spent = await send('/expenses', 'POST', regular);
  assert.equal(spent.status, 201);
  const list = await request('/expenses?month=' + month + '&q=%5B1%5D&categoryId=' + categoryId, { cookie });
  assert.equal(list.body.items.length, 1);
  assert.equal((await request('/expenses?from=2025-02-30', { cookie })).status, 400);
  assert.equal((await send('/expenses/' + spent.body._id, 'PATCH', { ...regular, amount: 2005 })).body.amount, 2005);
  assert.equal((await send('/categories/' + categoryId, 'PATCH', { name: 'Utilities', color: '#2563eb' })).status, 200);

  const template = { title: 'House rent', amount: 4001, categoryId, dueDay: 31, isActive: true, autoDeduct: false };
  const created = await send('/fixed-expenses', 'POST', template);
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const fixedPath = '/fixed-expenses?month=' + month;
  const pending = (await request(fixedPath, { cookie })).body.entries[0];
  assert.equal(pending.status, 'pending');
  assert.equal(pending.dueDate, dueDate(month, 31));
  assert.equal((await request(route, { cookie })).body.summary.spent, 2005);
  const pay = '/expenses/' + pending._id + '/pay';
  const payments = await Promise.all([send(pay, 'PATCH'), send(pay, 'PATCH')]);
  assert.deepEqual(payments.map(({ body }) => body.status), ['paid', 'paid']);
  assert.equal((await send('/fixed-expenses/' + created.body._id, 'PATCH', { ...template, amount: 5000, isActive: false })).status, 200);
  const revision = await FixedExpense.findById(created.body._id).lean();
  assert.equal(revision.versions.at(-1).month, shiftMonth(month, 1));
  assert.equal(revision.versions.at(-1).amount, 5000);
  assert.equal((await send('/fixed-expenses/' + created.body._id, 'DELETE')).status, 204);
  assert.equal((await request(fixedPath, { cookie })).body.entries[0].amount, 4001);

  const auto = await send('/fixed-expenses', 'POST', { ...template, title: 'Internet', amount: 101, dueDay: 1, autoDeduct: true });
  assert.equal(auto.status, 201);
  // Simulate a missed month without changing the machine or application clock.
  await FixedExpense.updateOne({ _id: auto.body._id }, {
    $set: { startMonth: priorMonth, 'versions.0.month': priorMonth },
    $unset: { generatedThrough: 1 },
  });
  await Promise.all([syncFixed(first.userId), syncFixed(first.userId)]);
  const prior = (await request('/fixed-expenses?month=' + priorMonth, { cookie })).body.entries;
  assert.equal(prior.length, 1);
  assert.equal(prior[0].paidAt, priorMonth + '-01');
  assert.equal(prior[0].status, 'paid');
  assert.equal((await send('/user/settings', 'PATCH', { carryForward: true, theme: 'dark' })).body.settings.theme, 'dark');
  const summary = (await request(route, { cookie })).body.summary;
  assert.equal(summary.carried, 499);
  assert.equal(summary.spent, 6107);
  assert.equal(summary.remaining, 94394);
  const report = (await request('/reports?month=' + month, { cookie })).body;
  assert.equal(report.history.length, 6);
  assert.equal(report.summary.fixed, 4102);
  assert.equal(report.summary.regular, 2005);
  assert.equal((await request(route, { cookie: second.cookie })).body.summary.spent, 0);
  assert.equal((await send('/categories/' + categoryId, 'DELETE')).status, 204);
  assert.equal((await send('/expenses', 'POST', regular)).status, 400);
  assert.equal((await send('/expenses/' + spent.body._id, 'DELETE')).status, 204);
  assert.equal((await send('/balances/' + added.body._id, 'DELETE')).status, 204);

  const login = await request('/auth/login', { ...standard, body: { email: first.account.email, password: first.account.password, remember: true } });
  assert.equal(login.status, 200);
  assert.match(login.cookie, /Max-Age=2592000/);
  const change = await send('/user/password', 'PATCH', {
    currentPassword: first.account.password, password: 'new-test-password', confirmPassword: 'new-test-password',
  });
  assert.equal(change.status, 204);
  assert.equal((await request('/auth/me', { cookie })).status, 401);
  const renewed = change.cookie.split(';')[0];
  assert.equal((await request('/auth/me', { cookie: renewed })).status, 200);
  const logout = await request('/auth/logout', { ...standard, cookie: renewed });
  assert.equal(logout.status, 204);
  assert.match(logout.cookie, /Expires=Thu, 01 Jan 1970/);
});
