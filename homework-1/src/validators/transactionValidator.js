'use strict';
const CURRENCIES = require('../utils/currencies');

const ACCOUNT_RE = /^ACC-[A-Za-z0-9]{5}$/;
const TYPES = ['deposit', 'withdrawal', 'transfer'];

function validateTransaction(body) {
  const details = [];
  const add = (field, message) => details.push({ field, message });
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return [{ field: 'body', message: 'Request body must be a JSON object' }];
  }
  const { fromAccount, toAccount, amount, currency, type } = body;

  if (typeof type !== 'string' || !TYPES.includes(type)) {
    add('type', `Type must be one of: ${TYPES.join(', ')}`);
  }

  const needFrom = type === 'withdrawal' || type === 'transfer';
  const needTo = type === 'deposit' || type === 'transfer';
  for (const [field, value, required] of [
    ['fromAccount', fromAccount, needFrom],
    ['toAccount', toAccount, needTo],
  ]) {
    if (value === undefined || value === null) {
      if (required) add(field, `${field} is required for type "${type}"`);
    } else if (typeof value !== 'string' || !ACCOUNT_RE.test(value)) {
      add(field, `${field} must match format ACC-XXXXX (5 alphanumeric characters)`);
    }
  }
  if (type === 'transfer' && fromAccount && fromAccount === toAccount) {
    add('toAccount', 'toAccount must differ from fromAccount');
  }

  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    add('amount', 'Amount must be a positive number');
  } else if (Math.abs(Math.round(amount * 100) - amount * 100) > 1e-6) {
    add('amount', 'Amount must have at most 2 decimal places');
  }

  if (typeof currency !== 'string' || !CURRENCIES.has(currency)) {
    add('currency', 'Invalid currency code');
  }
  return details;
}

module.exports = { validateTransaction, ACCOUNT_RE, TYPES };
