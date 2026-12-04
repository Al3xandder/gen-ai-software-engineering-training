'use strict';
const { ACCOUNT_RE } = require('../validators/transactionValidator');

function send(res, status, body, headers = {}) {
  const isStr = typeof body === 'string';
  res.writeHead(status, {
    'Content-Type': isStr ? 'text/csv; charset=utf-8' : 'application/json',
    ...headers,
  });
  res.end(isStr ? body : JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => {
      data += c;
      if (data.length > 1e6) { reject(Object.assign(new Error('Payload too large'), { status: 400 })); req.destroy(); }
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : undefined); }
      catch { reject(Object.assign(new Error('Invalid JSON body'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

// Parses YYYY-MM-DD or full ISO; a date-only `to` covers the whole day.
function parseDate(value, endOfDay) {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) return null;
  const d = new Date(value);
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) d.setUTCHours(23, 59, 59, 999);
  return d;
}

const fmt = (cents) => Math.round(cents) / 100;
const isAccountId = (s) => ACCOUNT_RE.test(s);

module.exports = { send, readJson, parseDate, fmt, isAccountId };
