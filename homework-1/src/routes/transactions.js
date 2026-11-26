'use strict';
const store = require('../models/store');
const { validateTransaction, TYPES } = require('../validators/transactionValidator');
const { send, readJson, parseDate } = require('../utils/helpers');

async function create(req, res) {
  const body = await readJson(req);
  const details = validateTransaction(body);
  if (details.length) return send(res, 400, { error: 'Validation failed', details });

  if (body.type !== 'deposit') {
    const bal = (store.balances(body.fromAccount)[body.currency] || 0);
    if (bal < Math.round(body.amount * 100)) {
      return send(res, 400, {
        error: 'Validation failed',
        details: [{ field: 'amount', message: 'Insufficient funds' }],
      });
    }
  }
  send(res, 201, store.create(body));
}

function filtered(query) {
  const details = [];
  const { accountId, type } = query;
  let from, to;
  if (type !== undefined && !TYPES.includes(type)) details.push({ field: 'type', message: `Type must be one of: ${TYPES.join(', ')}` });
  if (query.from !== undefined && !(from = parseDate(query.from, false))) details.push({ field: 'from', message: 'Invalid date' });
  if (query.to !== undefined && !(to = parseDate(query.to, true))) details.push({ field: 'to', message: 'Invalid date' });
  if (details.length) return { details };
  const list = store.all().filter((t) =>
    (!accountId || store.involves(t, accountId)) &&
    (!type || t.type === type) &&
    (!from || new Date(t.timestamp) >= from) &&
    (!to || new Date(t.timestamp) <= to));
  return { list };
}

function list(req, res, { query }) {
  const { list: l, details } = filtered(query);
  if (details) return send(res, 400, { error: 'Validation failed', details });
  send(res, 200, l);
}

function get(req, res, { params }) {
  const tx = store.byId(params.id);
  if (!tx) return send(res, 404, { error: 'Transaction not found' });
  send(res, 200, tx);
}

const csvCell = (v) => {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // CSV formula injection guard
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function exportTx(req, res, { query }) {
  const format = query.format || 'csv';
  if (format !== 'csv') return send(res, 400, { error: 'Validation failed', details: [{ field: 'format', message: 'Only csv is supported' }] });
  const { list: l, details } = filtered(query);
  if (details) return send(res, 400, { error: 'Validation failed', details });
  const cols = ['id', 'fromAccount', 'toAccount', 'amount', 'currency', 'type', 'timestamp', 'status'];
  const rows = [cols.join(','), ...l.map((t) => cols.map((c) => csvCell(t[c])).join(','))];
  send(res, 200, rows.join('\n') + '\n', { 'Content-Disposition': 'attachment; filename="transactions.csv"' });
}

module.exports = { create, list, get, exportTx };
