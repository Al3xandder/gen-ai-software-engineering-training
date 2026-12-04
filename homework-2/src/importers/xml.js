'use strict';

const { XMLParser, XMLValidator } = require('fast-xml-parser');

const parser = new XMLParser({
  parseTagValue: false,
  trimValues: true,
  isArray: (name) => name === 'ticket' || name === 'tag',
});

/** Parse XML (<tickets><ticket>…</ticket></tickets>) into raw ticket objects. */
function parseXml(text) {
  const valid = XMLValidator.validate(text);
  if (valid !== true) throw new Error(`Malformed XML: ${valid.err.msg} (line ${valid.err.line})`);
  const doc = parser.parse(text);
  const root = doc.tickets;
  if (root === undefined || root === null) throw new Error('XML root element must be <tickets>');
  const list = (root && root.ticket) || [];
  if (!list.length) throw new Error('XML contains no <ticket> elements');
  return list.map((t) => {
    const out = { ...t };
    const tags = t.tags && typeof t.tags === 'object' ? t.tags.tag : t.tags;
    out.tags = Array.isArray(tags) ? tags.map(String) : (tags ? [String(tags)] : []);
    out.metadata = t.metadata && typeof t.metadata === 'object' ? t.metadata : undefined;
    for (const k of Object.keys(out)) if (out[k] === '') delete out[k];
    return out;
  });
}

module.exports = { parseXml };
