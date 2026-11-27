'use strict';
const request = require('supertest');
const app = require('../src/app');
const store = require('../src/store');
const { parseCsv } = require('../src/importers/csv');
const { fixture, fixturePath } = require('./helpers');

beforeEach(() => store.clear());

describe('CSV import', () => {
  test('parses sample file with 50 rows and maps metadata/tags', () => {
    const rows = parseCsv(fixture('sample_tickets.csv'));
    expect(rows).toHaveLength(50);
    expect(rows[0].metadata.source).toBe('web_form');
    expect(rows[0].tags).toEqual(['login']);
  });
  test('imports all 50 tickets via multipart upload', async () => {
    const res = await request(app).post('/tickets/import').attach('file', fixturePath('sample_tickets.csv'));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ total: 50, successful: 50, failed: 0 });
    expect(store.size()).toBe(50);
  });
  test('reports per-row errors for invalid records', async () => {
    const res = await request(app).post('/tickets/import').attach('file', fixturePath('invalid_tickets.csv'));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ total: 2, successful: 1, failed: 1 });
    expect(res.body.errors[0].record).toBe(1);
  });
  test('returns 400 for malformed CSV', async () => {
    const res = await request(app).post('/tickets/import').attach('file', fixturePath('malformed.csv'));
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Malformed CSV/);
  });
  test('returns 400 for header-only CSV', async () => {
    const res = await request(app).post('/tickets/import?format=csv').set('Content-Type', 'text/csv').send('a,b\n');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/no data rows/);
  });
  test('accepts raw text/csv body', async () => {
    const res = await request(app).post('/tickets/import').set('Content-Type', 'text/csv').send(fixture('sample_tickets.csv'));
    expect(res.status).toBe(201);
    expect(res.body.successful).toBe(50);
  });
});
