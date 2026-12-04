'use strict';
// Deterministic sample-data generator: writes sample_tickets.{csv,json,xml} + invalid files.
const fs = require('fs');
const path = require('path');

const templates = [
  ['I cannot log in to my account', "I can't access my account since the password reset email never arrived. Please help.", ['login']],
  ['Two-factor code not accepted', 'My 2FA code is rejected every time I try to sign in to the dashboard.', ['2fa']],
  ['App crashes on startup', 'The application crashes with an error right after the splash screen. Critical for our team.', ['crash']],
  ['Refund for duplicate charge', 'I was charged twice on my credit card for the March invoice and need a refund.', ['billing']],
  ['Please add dark mode', 'A suggestion: it would be nice to have a dark mode. Minor but my team would love this feature.', ['feature']],
  ['Export button does nothing', 'Steps to reproduce: 1. open reports 2. click export. Expected a file, actual result is nothing.', ['bug']],
  ['Production down since noon', 'Our production environment is down and this is blocking all customers. Security team notified.', ['outage']],
  ['Cosmetic misalignment in footer', 'The footer icons are slightly misaligned. Cosmetic only, no rush at all.', ['ui']],
  ['Question about my plan', 'I would like to know what the next steps are for upgrading my current subscription plan.', ['plan']],
  ['Important: report timeout', 'The monthly report fails with a timeout error. Important and needed asap for the board meeting.', ['report']],
];
const sources = ['web_form', 'email', 'api', 'chat', 'phone'];
const devices = ['desktop', 'mobile', 'tablet'];
const browsers = ['Chrome', 'Firefox', 'Safari', 'Edge'];

function make(n) {
  return Array.from({ length: n }, (_, i) => {
    const [subject, description, tags] = templates[i % templates.length];
    return {
      customer_id: `CUST-${1000 + i}`,
      customer_email: `customer${i}@example.com`,
      customer_name: `Customer ${i}`,
      subject: `${subject} #${i + 1}`,
      description,
      tags,
      metadata: { source: sources[i % 5], browser: browsers[i % 4], device_type: devices[i % 3] },
    };
  });
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const csvCell = (s) => `"${String(s).replace(/"/g, '""')}"`;

const out = process.argv[2] || path.join(__dirname, '..', 'demo');
fs.mkdirSync(out, { recursive: true });

const csvCols = ['customer_id', 'customer_email', 'customer_name', 'subject', 'description', 'tags', 'source', 'browser', 'device_type'];
const csv = [csvCols.join(',')].concat(make(50).map((t) =>
  [t.customer_id, t.customer_email, t.customer_name, t.subject, t.description, t.tags.join(';'), t.metadata.source, t.metadata.browser, t.metadata.device_type].map(csvCell).join(','))).join('\n') + '\n';
fs.writeFileSync(path.join(out, 'sample_tickets.csv'), csv);
fs.writeFileSync(path.join(out, 'sample_tickets.json'), JSON.stringify(make(20), null, 2) + '\n');
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<tickets>\n' + make(30).map((t) =>
  `  <ticket>\n    <customer_id>${t.customer_id}</customer_id>\n    <customer_email>${t.customer_email}</customer_email>\n    <customer_name>${t.customer_name}</customer_name>\n    <subject>${esc(t.subject)}</subject>\n    <description>${esc(t.description)}</description>\n    <tags>${t.tags.map((x) => `<tag>${x}</tag>`).join('')}</tags>\n    <metadata><source>${t.metadata.source}</source><browser>${t.metadata.browser}</browser><device_type>${t.metadata.device_type}</device_type></metadata>\n  </ticket>`).join('\n') + '\n</tickets>\n';
fs.writeFileSync(path.join(out, 'sample_tickets.xml'), xml);

// Invalid files for negative tests
fs.writeFileSync(path.join(out, 'invalid_tickets.csv'),
  'customer_id,customer_email,customer_name,subject,description\nC1,not-an-email,Bob,Hello,short\nC2,ok@example.com,Amy,Valid subject,This description is long enough\n');
fs.writeFileSync(path.join(out, 'invalid_tickets.json'), JSON.stringify([
  { customer_id: 'C1', customer_email: 'bad', customer_name: 'Bob', subject: '', description: 'x' },
  { customer_id: 'C2', customer_email: 'amy@example.com', customer_name: 'Amy', subject: 'Valid', description: 'A long enough description', category: 'nonsense' },
], null, 2));
fs.writeFileSync(path.join(out, 'malformed.json'), '[{"customer_id": "C1", ');
fs.writeFileSync(path.join(out, 'malformed.xml'), '<tickets><ticket><subject>oops</ticket></tickets>');
fs.writeFileSync(path.join(out, 'malformed.csv'), 'a,b\n"unterminated,1\n');
console.log(`Samples written to ${out}`);
