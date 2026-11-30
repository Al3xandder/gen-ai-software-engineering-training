'use strict';
const request = require('supertest');
const app = require('../src/app');
const store = require('../src/store');
const { parseXml } = require('../src/importers/xml');
const { fixture, fixturePath } = require('./helpers');

beforeEach(() => store.clear());

describe('XML import', () => {
  test('parses 30 tickets with tags and metadata', () => {
    const rows = parseXml(fixture('sample_tickets.xml'));
    expect(rows).toHaveLength(30);
    expect(rows[0].tags).toEqual(['login']);
    expect(rows[0].metadata.source).toBe('web_form');
  });
  test('imports 30 tickets via upload', async () => {
    const res = await request(app).post('/tickets/import').attach('file', fixturePath('sample_tickets.xml'));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ total: 30, successful: 30, failed: 0, format: 'xml' });
  });
  test('returns 400 for malformed XML', async () => {
    const res = await request(app).post('/tickets/import').attach('file', fixturePath('malformed.xml'));
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Malformed XML/);
  });
  test('rejects wrong root element and empty list', () => {
    expect(() => parseXml('<foo/>')).toThrow(/root element/);
    expect(() => parseXml('<tickets></tickets>')).toThrow(/no <ticket>/);
  });
  test('handles single ticket, single tag and invalid data', async () => {
    const xml = '<tickets><ticket><customer_id>C1</customer_id><customer_email>bad</customer_email><customer_name>A</customer_name><subject>S</subject><description>long enough text</description><tags><tag>solo</tag></tags></ticket></tickets>';
    const res = await request(app).post('/tickets/import').set('Content-Type', 'application/xml').send(xml);
    expect(res.status).toBe(400);
    expect(res.body.errors[0].errors[0]).toMatch(/email/);
    expect(parseXml(xml)[0].tags).toEqual(['solo']);
  });
});
