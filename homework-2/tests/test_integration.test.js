'use strict';
const request = require('supertest');
const app = require('../src/app');
const store = require('../src/store');
const { valid, fixturePath } = require('./helpers');

beforeEach(() => store.clear());

describe('Integration workflows', () => {
  test('complete ticket lifecycle', async () => {
    const created = await request(app).post('/tickets').send(valid({ description: "I can't access my account, urgent login problem" }));
    const id = created.body.id;
    const cls = await request(app).post(`/tickets/${id}/auto-classify`);
    expect(cls.body).toMatchObject({ category: 'account_access', priority: 'urgent' });
    await request(app).put(`/tickets/${id}`).send({ status: 'in_progress', assigned_to: 'agent7' });
    const resolved = await request(app).put(`/tickets/${id}`).send({ status: 'resolved' });
    expect(resolved.body.resolved_at).not.toBeNull();
    expect((await request(app).delete(`/tickets/${id}`)).status).toBe(204);
    expect((await request(app).get(`/tickets/${id}`)).status).toBe(404);
  });
  test('bulk import with auto-classification', async () => {
    const res = await request(app).post('/tickets/import?auto_classify=true').attach('file', fixturePath('sample_tickets.csv'));
    expect(res.body.successful).toBe(50);
    const all = (await request(app).get('/tickets')).body;
    expect(all.every((t) => t.classification && t.classification.confidence >= 0)).toBe(true);
    expect(all.some((t) => t.category === 'billing_question')).toBe(true);
  });
  test('combined filtering by category and priority', async () => {
    await request(app).post('/tickets/import?auto_classify=true').attach('file', fixturePath('sample_tickets.json'));
    const res = await request(app).get('/tickets?category=billing_question&priority=medium');
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((t) => t.category === 'billing_question' && t.priority === 'medium')).toBe(true);
  });
  test('20+ concurrent operations', async () => {
    const results = await Promise.all(Array.from({ length: 30 }, (_, i) =>
      request(app).post('/tickets?auto_classify=true').send(valid({ customer_id: `C${i}` }))));
    expect(results.every((r) => r.status === 201)).toBe(true);
    expect(new Set(results.map((r) => r.body.id)).size).toBe(30);
    const reads = await Promise.all(results.map((r) => request(app).get(`/tickets/${r.body.id}`)));
    expect(reads.every((r) => r.status === 200)).toBe(true);
    expect(store.size()).toBe(30);
  });
  test('mixed-format imports accumulate', async () => {
    await request(app).post('/tickets/import').attach('file', fixturePath('sample_tickets.csv'));
    await request(app).post('/tickets/import').attach('file', fixturePath('sample_tickets.json'));
    await request(app).post('/tickets/import').attach('file', fixturePath('sample_tickets.xml'));
    expect(store.size()).toBe(100);
  });
});
