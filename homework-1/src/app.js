'use strict';
const http = require('http');
const transactions = require('./routes/transactions');
const accounts = require('./routes/accounts');
const { send } = require('./utils/helpers');
const { createRateLimiter } = require('./rateLimiter');

// Order matters: /transactions/export before /transactions/:id
const routes = [
  ['POST', '/transactions', transactions.create],
  ['GET', '/transactions', transactions.list],
  ['GET', '/transactions/export', transactions.exportTx],
  ['GET', '/transactions/:id', transactions.get],
  ['GET', '/accounts/:accountId/balance', accounts.balance],
  ['GET', '/accounts/:accountId/summary', accounts.summary],
].map(([method, path, handler]) => ({
  method, handler,
  re: new RegExp('^' + path.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '/?$'),
}));

function createApp({ rateLimit = { max: 100, windowMs: 60000 } } = {}) {
  const limiter = createRateLimiter(rateLimit);
  return http.createServer(async (req, res) => {
    try {
      const rl = limiter(req.socket.remoteAddress);
      if (!rl.allowed) return send(res, 429, { error: 'Too many requests' }, { 'Retry-After': String(rl.retryAfter) });

      const url = new URL(req.url, 'http://localhost');
      let pathMatched = false;
      for (const r of routes) {
        const m = r.re.exec(url.pathname);
        if (!m) continue;
        pathMatched = true;
        if (r.method !== req.method) continue;
        const params = Object.fromEntries(Object.entries(m.groups || {}).map(([k, v]) => [k, decodeURIComponent(v)]));
        return await r.handler(req, res, { params, query: Object.fromEntries(url.searchParams) });
      }
      send(res, pathMatched ? 405 : 404, { error: pathMatched ? 'Method not allowed' : 'Not found' });
    } catch (err) {
      const status = err.status || 500;
      send(res, status, { error: status === 500 ? 'Internal server error' : err.message });
    }
  });
}
module.exports = { createApp };
