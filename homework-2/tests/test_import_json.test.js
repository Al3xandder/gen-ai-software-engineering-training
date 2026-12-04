'use strict';
const request = require('supertest');
const app = require('../src/app');
const store = require('../src/store');
const { parseJson } = require('../src/importers/json');
const { fixture, fixturePath } = require('./helpers');

beforeEach(() => store.clear());

describe('JSON import', () => {
  test('parses array and {tickets: []} shapes', () => {
    expect(parseJson(fixture('sample_tickets.json'))).toHaveLength(20);
    expect(parseJson('{"tickets":[{}]}')).toHaveLength(1);
  });
  test('imports 20 tickets from file upload', async () => {
    const res = await request(app).post('/tickets/import').attach('file', fixturePath('sample_tickets.json'));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ total: 20, successful: 20, failed: 0, format: 'json' });
  });
  test('reports validation errors per record', async () => {
    const res = await request(app).post('/tickets/import').attach('file', fixturePath('invalid_tickets.json'));
    expect(res.body.failed).toBe(2);
    expect(res.status).toBe(400); // nothing succeeded
    expect(res.body.errors[1].errors.join()).toMatch(/category/);
  });
  test('returns 400 for malformed JSON and wrong shape', async () => {
    const bad = await request(app).post('/tickets/import').attach('file', fixturePath('malformed.json'));
    expect(bad.status).toBe(400);
    expect(bad.body.error).toMatch(/Malformed JSON/);
    const shape = await request(app).post('/tickets/import?format=json').set('Content-Type', 'text/plain').send('{"a":1}');
    expect(shape.body.error).toMatch(/array of tickets/);
  });
  test('accepts a JSON array body and rejects missing/unknown input', async () => {
    const ok = await request(app).post('/tickets/import').send(JSON.parse(fixture('sample_tickets.json')));
    expect(ok.status).toBe(201);
    expect((await request(app).post('/tickets/import')).status).toBe(400);
    expect((await request(app).post('/tickets/import').attach('file', Buffer.from('x'), 'data.bin')).body.error).toMatch(/detect/);
    expect((await request(app).post('/tickets/import?format=yaml').set('Content-Type', 'text/plain').send('x')).body.error).toMatch(/Unsupported/);
  });
});
