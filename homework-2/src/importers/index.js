'use strict';

const { parseCsv } = require('./csv');
const { parseJson } = require('./json');
const { parseXml } = require('./xml');
const Ticket = require('../models/ticket');
const store = require('../store');
const { classifyTicket } = require('../classifier');

const PARSERS = { csv: parseCsv, json: parseJson, xml: parseXml };

function detectFormat({ format, filename, mimetype }) {
  if (format) return String(format).toLowerCase();
  const ext = (filename || '').split('.').pop().toLowerCase();
  if (PARSERS[ext]) return ext;
  const mt = (mimetype || '').toLowerCase();
  if (mt.includes('csv')) return 'csv';
  if (mt.includes('json')) return 'json';
  if (mt.includes('xml')) return 'xml';
  return null;
}

/**
 * Import tickets from text. Returns summary {format,total,successful,failed,errors,ids}.
 * Throws Error for unsupported format or malformed file.
 */
function importTickets(text, { format, autoClassify = false } = {}) {
  const parse = PARSERS[format];
  if (!parse) throw new Error(`Unsupported or undetected format. Use csv, json or xml.`);
  const records = parse(text);
  const summary = { format, total: records.length, successful: 0, failed: 0, errors: [], ids: [] };
  records.forEach((rec, i) => {
    const errors = Ticket.validate(rec);
    if (errors.length) {
      summary.failed += 1;
      summary.errors.push({ record: i + 1, errors });
      return;
    }
    const ticket = Ticket.build(rec);
    if (autoClassify) classifyTicket(ticket);
    store.insert(ticket);
    summary.successful += 1;
    summary.ids.push(ticket.id);
  });
  return summary;
}

module.exports = { importTickets, detectFormat };
