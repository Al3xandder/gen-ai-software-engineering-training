'use strict';

const { parse } = require('csv-parse/sync');

const splitList = (v) => (v ? String(v).split(/[;|]/).map((s) => s.trim()).filter(Boolean) : []);

/** Parse CSV text (header row required) into raw ticket objects. */
function parseCsv(text) {
  let rows;
  try {
    rows = parse(text, { columns: true, skip_empty_lines: true, trim: true, bom: true });
  } catch (e) {
    throw new Error(`Malformed CSV: ${e.message}`);
  }
  if (!rows.length) throw new Error('CSV contains no data rows');
  return rows.map((r) => {
    const t = { ...r };
    t.tags = splitList(r.tags);
    t.metadata = {
      source: r.source || r.metadata_source || undefined,
      browser: r.browser || r.metadata_browser || undefined,
      device_type: r.device_type || r.metadata_device_type || undefined,
    };
    for (const k of ['source', 'browser', 'device_type', 'metadata_source', 'metadata_browser', 'metadata_device_type']) delete t[k];
    for (const k of Object.keys(t)) if (t[k] === '') delete t[k];
    return t;
  });
}

module.exports = { parseCsv };
