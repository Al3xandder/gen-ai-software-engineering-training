'use strict';

// In-memory decision log (classification decisions etc.), capped to avoid unbounded growth.
const MAX = 10000;
const entries = [];

function log(event, details = {}) {
  const entry = { at: new Date().toISOString(), event, ...details };
  entries.push(entry);
  if (entries.length > MAX) entries.shift();
  if (process.env.LOG_STDOUT === '1') console.log(JSON.stringify(entry));
  return entry;
}

function getAll(filter = {}) {
  return entries.filter((e) => Object.entries(filter).every(([k, v]) => e[k] === v));
}

function clear() {
  entries.length = 0;
}

module.exports = { log, getAll, clear };
