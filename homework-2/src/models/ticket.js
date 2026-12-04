'use strict';

const { randomUUID } = require('crypto');
const C = require('./../constants');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isStr = (v) => typeof v === 'string';

/**
 * Validate a (possibly partial) ticket payload.
 * @param {object} data
 * @param {{partial?: boolean}} opts partial=true skips required-field checks (used by PUT)
 * @returns {string[]} list of human-readable errors (empty when valid)
 */
function validate(data, { partial = false } = {}) {
  const errors = [];
  if (!data || typeof data !== 'object' || Array.isArray(data)) return ['Payload must be an object'];

  const required = ['customer_id', 'customer_email', 'customer_name', 'subject', 'description'];
  for (const f of required) {
    if (data[f] === undefined || data[f] === null || data[f] === '') {
      if (!partial) errors.push(`${f} is required`);
    }
  }
  const has = (f) => data[f] !== undefined && data[f] !== null && data[f] !== '';

  for (const f of ['customer_id', 'customer_name']) {
    if (has(f) && !isStr(data[f])) errors.push(`${f} must be a string`);
  }
  if (has('customer_email') && (!isStr(data.customer_email) || !EMAIL_RE.test(data.customer_email))) {
    errors.push('customer_email must be a valid email address');
  }
  if (has('subject')) {
    if (!isStr(data.subject) || data.subject.length < 1 || data.subject.length > 200) {
      errors.push('subject must be a string of 1-200 characters');
    }
  }
  if (has('description')) {
    if (!isStr(data.description) || data.description.length < 10 || data.description.length > 2000) {
      errors.push('description must be a string of 10-2000 characters');
    }
  }
  const enums = { category: C.CATEGORIES, priority: C.PRIORITIES, status: C.STATUSES };
  for (const [f, allowed] of Object.entries(enums)) {
    if (has(f) && !allowed.includes(data[f])) errors.push(`${f} must be one of: ${allowed.join(', ')}`);
  }
  if (data.assigned_to !== undefined && data.assigned_to !== null && !isStr(data.assigned_to)) {
    errors.push('assigned_to must be a string or null');
  }
  if (data.tags !== undefined && data.tags !== null) {
    if (!Array.isArray(data.tags) || !data.tags.every(isStr)) errors.push('tags must be an array of strings');
  }
  if (data.metadata !== undefined && data.metadata !== null) {
    const m = data.metadata;
    if (typeof m !== 'object' || Array.isArray(m)) {
      errors.push('metadata must be an object');
    } else {
      if (m.source !== undefined && m.source !== null && m.source !== '' && !C.SOURCES.includes(m.source)) {
        errors.push(`metadata.source must be one of: ${C.SOURCES.join(', ')}`);
      }
      if (m.device_type !== undefined && m.device_type !== null && m.device_type !== '' && !C.DEVICE_TYPES.includes(m.device_type)) {
        errors.push(`metadata.device_type must be one of: ${C.DEVICE_TYPES.join(', ')}`);
      }
      if (m.browser !== undefined && m.browser !== null && !isStr(m.browser)) errors.push('metadata.browser must be a string');
    }
  }
  return errors;
}

function cleanMetadata(m = {}) {
  return {
    source: m.source || 'api',
    browser: m.browser || null,
    device_type: m.device_type || null,
  };
}

/** Build a full ticket from a validated payload. */
function build(data) {
  const now = new Date().toISOString();
  const status = data.status || 'new';
  return {
    id: randomUUID(),
    customer_id: data.customer_id,
    customer_email: data.customer_email,
    customer_name: data.customer_name,
    subject: data.subject,
    description: data.description,
    category: data.category || 'other',
    priority: data.priority || 'medium',
    status,
    created_at: now,
    updated_at: now,
    resolved_at: status === 'resolved' || status === 'closed' ? now : null,
    assigned_to: data.assigned_to || null,
    tags: data.tags || [],
    metadata: cleanMetadata(data.metadata),
    classification: null,
  };
}

const UPDATABLE = ['customer_id', 'customer_email', 'customer_name', 'subject', 'description',
  'category', 'priority', 'status', 'assigned_to', 'tags'];

/** Apply a validated partial update to an existing ticket (mutates & returns it). */
function applyUpdate(ticket, data) {
  for (const f of UPDATABLE) if (data[f] !== undefined) ticket[f] = data[f];
  if (data.metadata) ticket.metadata = cleanMetadata({ ...ticket.metadata, ...data.metadata });
  const now = new Date().toISOString();
  ticket.updated_at = now;
  if (data.status) {
    if (data.status === 'resolved' || data.status === 'closed') ticket.resolved_at = ticket.resolved_at || now;
    else ticket.resolved_at = null;
  }
  return ticket;
}

module.exports = { validate, build, applyUpdate };
