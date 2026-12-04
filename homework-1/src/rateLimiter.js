'use strict';
// Fixed-window limiter: `max` requests per `windowMs` per IP.
function createRateLimiter({ max = 100, windowMs = 60000 } = {}) {
  const hits = new Map();
  return function check(ip, now = Date.now()) {
    let e = hits.get(ip);
    if (!e || now >= e.reset) { e = { count: 0, reset: now + windowMs }; hits.set(ip, e); }
    e.count++;
    if (hits.size > 10000) for (const [k, v] of hits) if (now >= v.reset) hits.delete(k);
    return { allowed: e.count <= max, retryAfter: Math.ceil((e.reset - now) / 1000) };
  };
}
module.exports = { createRateLimiter };
