'use strict';
const Ticket = require('../src/models/ticket');
const { valid } = require('./helpers');

describe('Ticket model validation', () => {
  test('accepts a valid payload', () => expect(Ticket.validate(valid())).toEqual([]));
  test('rejects non-object payload', () => {
    expect(Ticket.validate(null)).toHaveLength(1);
    expect(Ticket.validate([])).toHaveLength(1);
  });
  test('reports all missing required fields', () => expect(Ticket.validate({})).toHaveLength(5));
  test('rejects invalid email', () => expect(Ticket.validate(valid({ customer_email: 'a@b' }))[0]).toMatch(/email/));
  test('enforces subject length 1-200', () => {
    expect(Ticket.validate(valid({ subject: 'x'.repeat(201) }))).toHaveLength(1);
    expect(Ticket.validate(valid({ subject: 'x'.repeat(200) }))).toEqual([]);
  });
  test('enforces description length 10-2000', () => {
    expect(Ticket.validate(valid({ description: 'short' }))).toHaveLength(1);
    expect(Ticket.validate(valid({ description: 'x'.repeat(2001) }))).toHaveLength(1);
  });
  test('rejects invalid enums, tags and metadata', () => {
    const errs = Ticket.validate(valid({ category: 'x', priority: 'y', status: 'z', tags: 'a', metadata: { source: 's', device_type: 'd', browser: 5 }, assigned_to: 3 }));
    expect(errs.length).toBe(8);
    expect(Ticket.validate(valid({ metadata: [] }))).toHaveLength(1);
    expect(Ticket.validate(valid({ customer_id: 5 }))).toHaveLength(1);
  });
  test('build applies defaults and unique ids', () => {
    const a = Ticket.build(valid()); const b = Ticket.build(valid({ status: 'closed' }));
    expect(a.id).not.toBe(b.id);
    expect(a.metadata).toEqual({ source: 'api', browser: null, device_type: null });
    expect(b.resolved_at).not.toBeNull();
  });
  test('partial validation and applyUpdate merge metadata', () => {
    expect(Ticket.validate({ subject: 'ok' }, { partial: true })).toEqual([]);
    const t = Ticket.build(valid({ metadata: { source: 'chat' } }));
    Ticket.applyUpdate(t, { metadata: { browser: 'Chrome' }, tags: ['a'] });
    expect(t.metadata).toEqual({ source: 'chat', browser: 'Chrome', device_type: null });
    expect(t.tags).toEqual(['a']);
  });
});
