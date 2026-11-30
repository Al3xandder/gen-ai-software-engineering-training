'use strict';
const request = require('supertest');
const app = require('../src/app');
const store = require('../src/store');
const logger = require('../src/logger');
const { classify } = require('../src/classifier');
const { valid } = require('./helpers');

beforeEach(() => { store.clear(); logger.clear(); });

describe('Classification', () => {
  test('account_access', () => expect(classify('Login problem', 'I forgot my password and 2FA fails').category).toBe('account_access'));
  test('technical_issue', () => expect(classify('Crash', 'The app throws an error and crashes').category).toBe('technical_issue'));
  test('billing_question', () => expect(classify('Invoice', 'I need a refund for a duplicate charge').category).toBe('billing_question'));
  test('feature_request', () => expect(classify('Idea', 'Please add a new feature, an enhancement').category).toBe('feature_request'));
  test('bug_report', () => expect(classify('Bug', 'Steps to reproduce: expected X, actual Y').category).toBe('bug_report'));
  test('other when nothing matches, with low confidence', () => {
    const r = classify('Hello', 'Just saying hello to everybody here');
    expect(r.category).toBe('other');
    expect(r.confidence).toBeLessThan(0.5);
  });
  test('priority rules urgent/high/medium/low', () => {
    expect(classify('x', "I can't access production, it is critical").priority).toBe('urgent');
    expect(classify('x', 'This is important and blocking').priority).toBe('high');
    expect(classify('x', 'Some ordinary text here').priority).toBe('medium');
    expect(classify('x', 'A minor cosmetic issue').priority).toBe('low');
  });
  test('result contains confidence 0-1, reasoning and keywords', () => {
    const r = classify('Refund', 'invoice refund charge asap');
    expect(r.confidence).toBeGreaterThan(0.5);
    expect(r.confidence).toBeLessThanOrEqual(1);
    expect(r.reasoning).toMatch(/billing_question/);
    expect(r.keywords).toEqual(expect.arrayContaining(['refund', 'asap']));
  });
  test('POST /tickets/:id/auto-classify stores result and logs decision', async () => {
    const { body } = await request(app).post('/tickets').send(valid({ subject: 'Production down', description: 'Production down, critical security issue' }));
    const res = await request(app).post(`/tickets/${body.id}/auto-classify`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ticket_id: body.id, priority: 'urgent' });
    const stored = (await request(app).get(`/tickets/${body.id}`)).body;
    expect(stored.classification.confidence).toBe(res.body.confidence);
    expect(stored.priority).toBe('urgent');
    expect(logger.getAll({ event: 'auto_classify' })).toHaveLength(1);
    expect((await request(app).get('/decisions')).body).toHaveLength(1);
    expect((await request(app).post('/tickets/nope/auto-classify')).status).toBe(404);
  });
  test('auto-classify on creation (flag) and manual override is logged', async () => {
    const created = await request(app).post('/tickets?auto_classify=true').send(valid({ description: 'I cannot log in, password reset fails' }));
    expect(created.body.category).toBe('account_access');
    expect(created.body.classification.manual_override).toBe(false);
    const upd = await request(app).put(`/tickets/${created.body.id}`).send({ category: 'billing_question' });
    expect(upd.body.category).toBe('billing_question');
    expect(upd.body.classification.manual_override).toBe(true);
    expect(logger.getAll({ event: 'manual_override' })).toHaveLength(1);
    const viaBody = await request(app).post('/tickets').send(valid({ auto_classify: true }));
    expect(viaBody.body.classification).not.toBeNull();
  });
});
