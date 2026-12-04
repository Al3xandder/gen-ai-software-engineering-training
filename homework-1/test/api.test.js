'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');
const store = require('../src/models/store');

let server, base;
before(async () => { server = createApp({ rateLimit: { max: 1000, windowMs: 60000 } }); await new Promise((r) => server.listen(0, r)); base = `http://localhost:${server.address().port}`; });
after(() => server.close());
beforeEach(() => store.reset());

const post = (b) => fetch(`${base}/transactions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
const dep = (to, amount = 100, currency = 'USD') => post({ toAccount: to, amount, currency, type: 'deposit' });

test('create + get + list', async () => {
  const r = await dep('ACC-12345', 100.5);
  assert.strictEqual(r.status, 201);
  const tx = await r.json();
  assert.strictEqual(tx.status, 'completed');
  assert.strictEqual((await fetch(`${base}/transactions/${tx.id}`)).status, 200);
  assert.strictEqual((await (await fetch(`${base}/transactions`)).json()).length, 1);
  assert.strictEqual((await fetch(`${base}/transactions/nope`)).status, 404);
});

test('validation errors', async () => {
  const r = await post({ fromAccount: 'bad', toAccount: 'ACC-1', amount: -5.123, currency: 'XXX', type: 'transfer' });
  assert.strictEqual(r.status, 400);
  const b = await r.json();
  assert.strictEqual(b.error, 'Validation failed');
  assert.deepStrictEqual(b.details.map((d) => d.field).sort(), ['amount', 'currency', 'fromAccount', 'toAccount']);
  assert.strictEqual((await post({ toAccount: 'ACC-12345', amount: 1.234, currency: 'USD', type: 'deposit' })).status, 400);
  assert.strictEqual((await post({ toAccount: 'ACC-12345', amount: '5', currency: 'USD', type: 'deposit' })).status, 400);
  const bad = await fetch(`${base}/transactions`, { method: 'POST', body: '{oops' });
  assert.strictEqual(bad.status, 400);
});

test('balance, transfer, insufficient funds', async () => {
  await dep('ACC-AAAAA', 100);
  assert.strictEqual((await post({ fromAccount: 'ACC-AAAAA', toAccount: 'ACC-BBBBB', amount: 30.25, currency: 'USD', type: 'transfer' })).status, 201);
  assert.strictEqual((await post({ fromAccount: 'ACC-AAAAA', amount: 500, currency: 'USD', type: 'withdrawal' })).status, 400);
  assert.strictEqual((await post({ fromAccount: 'ACC-AAAAA', amount: 20, currency: 'USD', type: 'withdrawal' })).status, 201);
  assert.deepStrictEqual((await (await fetch(`${base}/accounts/ACC-AAAAA/balance`)).json()).balances, { USD: 49.75 });
  assert.deepStrictEqual((await (await fetch(`${base}/accounts/ACC-BBBBB/balance`)).json()).balances, { USD: 30.25 });
  assert.strictEqual((await fetch(`${base}/accounts/nope/balance`)).status, 400);
});

test('filters', async () => {
  await dep('ACC-AAAAA', 100);
  await post({ fromAccount: 'ACC-AAAAA', toAccount: 'ACC-BBBBB', amount: 10, currency: 'USD', type: 'transfer' });
  const get = async (q) => (await fetch(`${base}/transactions?${q}`)).json();
  assert.strictEqual((await get('accountId=ACC-BBBBB')).length, 1);
  assert.strictEqual((await get('type=deposit')).length, 1);
  assert.strictEqual((await get('accountId=ACC-AAAAA&type=transfer')).length, 1);
  const today = new Date().toISOString().slice(0, 10);
  assert.strictEqual((await get(`from=${today}&to=${today}`)).length, 2);
  assert.strictEqual((await get('from=2000-01-01&to=2000-01-31')).length, 0);
  assert.strictEqual((await fetch(`${base}/transactions?from=zzz`)).status, 400);
});

test('summary + csv export', async () => {
  await dep('ACC-AAAAA', 100);
  await post({ fromAccount: 'ACC-AAAAA', amount: 40, currency: 'USD', type: 'withdrawal' });
  const s = await (await fetch(`${base}/accounts/ACC-AAAAA/summary`)).json();
  assert.deepStrictEqual([s.totalDeposits, s.totalWithdrawals, s.transactionCount], [{ USD: 100 }, { USD: 40 }, 2]);
  const r = await fetch(`${base}/transactions/export?format=csv`);
  assert.match(r.headers.get('content-type'), /text\/csv/);
  assert.strictEqual((await r.text()).trim().split('\n').length, 3);
});

test('rate limiting', async () => {
  const s = createApp({ rateLimit: { max: 3, windowMs: 60000 } });
  await new Promise((r) => s.listen(0, r));
  const u = `http://localhost:${s.address().port}/transactions`;
  const codes = [];
  for (let i = 0; i < 5; i++) codes.push((await fetch(u)).status);
  s.close();
  assert.deepStrictEqual(codes, [200, 200, 200, 429, 429]);
});
