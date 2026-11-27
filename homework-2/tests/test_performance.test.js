'use strict';
const request = require('supertest');
const app = require('../src/app');
const store = require('../src/store');
const { classify } = require('../src/classifier');
const { parseCsv } = require('../src/importers/csv');
const { fixture, fixturePath, valid } = require('./helpers');

beforeEach(() => store.clear());
const time = async (fn) => { const s = process.hrtime.bigint(); await fn(); return Number(process.hrtime.bigint() - s) / 1e6; };

describe('Performance benchmarks', () => {
  test('imports 50-row CSV in < 1000 ms', async () => {
    expect(await time(() => request(app).post('/tickets/import').attach('file', fixturePath('sample_tickets.csv')))).toBeLessThan(1000);
  });
  test('imports 1000-row CSV in < 3000 ms', async () => {
    const lines = fixture('sample_tickets.csv').trim().split('\n');
    const big = [lines[0]].concat(Array.from({ length: 1000 }, (_, i) => lines[1 + (i % 50)])).join('\n');
    const res = { v: null };
    expect(await time(async () => { res.v = await request(app).post('/tickets/import?format=csv').set('Content-Type', 'text/csv').send(big); })).toBeLessThan(3000);
    expect(res.v.body.successful).toBe(1000);
  });
  test('classifies 5000 tickets in < 1500 ms', async () => {
    expect(await time(() => { for (let i = 0; i < 5000; i++) classify('Refund', 'invoice refund charge asap please'); })).toBeLessThan(1500);
  });
  test('50 concurrent creates in < 2000 ms', async () => {
    expect(await time(() => Promise.all(Array.from({ length: 50 }, () => request(app).post('/tickets').send(valid()))))).toBeLessThan(2000);
  });
  test('filtering 1000 tickets in < 500 ms', async () => {
    const lines = fixture('sample_tickets.csv').trim().split('\n');
    const big = [lines[0]].concat(Array.from({ length: 1000 }, (_, i) => lines[1 + (i % 50)])).join('\n');
    await request(app).post('/tickets/import?format=csv&auto_classify=true').set('Content-Type', 'text/csv').send(big);
    expect(await time(() => request(app).get('/tickets?category=other&priority=medium'))).toBeLessThan(500);
    expect(parseCsv(big)).toHaveLength(1000);
  });
});
