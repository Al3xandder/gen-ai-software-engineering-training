'use strict';
const store = require('../models/store');
const { send, fmt, isAccountId } = require('../utils/helpers');

function checkId(res, id) {
  if (isAccountId(id)) return true;
  send(res, 400, { error: 'Validation failed', details: [{ field: 'accountId', message: 'accountId must match format ACC-XXXXX' }] });
  return false;
}

function balance(req, res, { params }) {
  if (!checkId(res, params.accountId)) return;
  const c = store.balances(params.accountId);
  const balances = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, fmt(v)]));
  send(res, 200, { accountId: params.accountId, balances });
}

function summary(req, res, { params }) {
  if (!checkId(res, params.accountId)) return;
  const id = params.accountId;
  const txs = store.all().filter((t) => store.involves(t, id));
  const sum = (type, side) => {
    const out = {};
    for (const t of txs) if (t.type === type && t[side] === id) out[t.currency] = (out[t.currency] || 0) + Math.round(t.amount * 100);
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, fmt(v)]));
  };
  send(res, 200, {
    accountId: id,
    totalDeposits: sum('deposit', 'toAccount'),
    totalWithdrawals: sum('withdrawal', 'fromAccount'),
    transactionCount: txs.length,
    mostRecentTransactionDate: txs.length ? txs[txs.length - 1].timestamp : null,
  });
}

module.exports = { balance, summary };
