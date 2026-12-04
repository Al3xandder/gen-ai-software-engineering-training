'use strict';
const request = require('supertest');
const app = require('../src/app');
const store = require('../src/store');
const { valid } = require('./helpers');

beforeEach(() => store.clear());

describe('Ticket API', () => {
  test('POST /tickets creates a ticket (201) with defaults', async () => {
    const res = await request(app).post('/tickets').send(valid());
    expect(res.status).toBe(201);
    expect(res.body.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(res.body).toMatchObject({ status: 'new', category: 'other', priority: 'medium', resolved_at: null });
  });
  test('POST /tickets returns 400 with details on invalid payload', async () => {
    const res = await request(app).post('/tickets').send({ customer_email: 'nope' });
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBeGreaterThan(1);
  });
  test('POST /tickets with invalid JSON body returns 400', async () => {
    const res = await request(app).post('/tickets').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
  });
  test('GET /tickets lists tickets', async () => {
    await request(app).post('/tickets').send(valid());
    await request(app).post('/tickets').send(valid({ customer_id: 'C-2' }));
    const res = await request(app).get('/tickets');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.headers['x-total-count']).toBe('2');
  });
  test('GET /tickets filters by category, status and search', async () => {
    await request(app).post('/tickets').send(valid({ category: 'billing_question', status: 'resolved' }));
    await request(app).post('/tickets').send(valid({ subject: 'Other thing' }));
    expect((await request(app).get('/tickets?category=billing_question')).body).toHaveLength(1);
    expect((await request(app).get('/tickets?status=resolved')).body).toHaveLength(1);
    expect((await request(app).get('/tickets?q=other thing')).body).toHaveLength(1);
    expect((await request(app).get('/tickets?limit=1&offset=1')).body).toHaveLength(1);
  });
  test('GET /tickets/:id returns the ticket', async () => {
    const { body } = await request(app).post('/tickets').send(valid());
    const res = await request(app).get(`/tickets/${body.id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(body.id);
  });
  test('GET /tickets/:id returns 404 for unknown id', async () => {
    const res = await request(app).get('/tickets/does-not-exist');
    expect(res.status).toBe(404);
  });
  test('PUT /tickets/:id updates fields and resolved_at', async () => {
    const { body } = await request(app).post('/tickets').send(valid());
    const res = await request(app).put(`/tickets/${body.id}`).send({ status: 'resolved', assigned_to: 'agent1' });
    expect(res.status).toBe(200);
    expect(res.body.assigned_to).toBe('agent1');
    expect(res.body.resolved_at).not.toBeNull();
    const reopened = await request(app).put(`/tickets/${body.id}`).send({ status: 'in_progress' });
    expect(reopened.body.resolved_at).toBeNull();
  });
  test('PUT /tickets/:id validates and 404s', async () => {
    const { body } = await request(app).post('/tickets').send(valid());
    expect((await request(app).put(`/tickets/${body.id}`).send({ priority: 'huge' })).status).toBe(400);
    expect((await request(app).put('/tickets/nope').send({ status: 'closed' })).status).toBe(404);
  });
  test('DELETE /tickets/:id removes ticket (204) then 404', async () => {
    const { body } = await request(app).post('/tickets').send(valid());
    expect((await request(app).delete(`/tickets/${body.id}`)).status).toBe(204);
    expect((await request(app).delete(`/tickets/${body.id}`)).status).toBe(404);
  });
  test('unknown routes return 404 JSON and /health is ok', async () => {
    expect((await request(app).get('/nope')).status).toBe(404);
    expect((await request(app).get('/health')).body.status).toBe('ok');
    expect((await request(app).options('/tickets')).status).toBe(204);
  });
});
