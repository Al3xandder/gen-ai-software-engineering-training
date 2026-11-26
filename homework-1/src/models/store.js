'use strict';
const crypto = require('crypto');

let transactions = [];

function create({ fromAccount, toAccount, amount, currency, type }) {
  const tx = {
    id: crypto.randomUUID(),
    fromAccount: fromAccount ?? null,
    toAccount: toAccount ?? null,
    amount: Math.round(amount * 100) / 100,
    currency,
    type,
    timestamp: new Date().toISOString(),
    status: 'completed',
  };
  transactions.push(tx);
  return tx;
}

const all = () => transactions;
const byId = (id) => transactions.find((t) => t.id === id);
const reset = () => { transactions = []; };

const involves = (t, acc) => t.fromAccount === acc || t.toAccount === acc;

// Balance in minor units (cents) per currency, completed transactions only.
function balances(accountId) {
  const cents = {};
  for (const t of transactions) {
    if (t.status !== 'completed' || !involves(t, accountId)) continue;
    const c = Math.round(t.amount * 100);
    cents[t.currency] ??= 0;
    if (t.type === 'deposit' && t.toAccount === accountId) cents[t.currency] += c;
    else if (t.type === 'withdrawal' && t.fromAccount === accountId) cents[t.currency] -= c;
    else if (t.type === 'transfer') {
      if (t.toAccount === accountId) cents[t.currency] += c;
      if (t.fromAccount === accountId) cents[t.currency] -= c;
    }
  }
  return cents;
}

module.exports = { create, all, byId, reset, balances, involves };
