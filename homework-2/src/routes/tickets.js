'use strict';

const express = require('express');
const multer = require('multer');
const Ticket = require('../models/ticket');
const store = require('../store');
const logger = require('../logger');
const { classifyTicket } = require('../classifier');
const { importTickets, detectFormat } = require('../importers');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const truthy = (v) => v === true || v === 'true' || v === '1' || v === 1;

router.post('/import', (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ error: 'Upload failed', details: [err.message] });
    let text; let filename; let mimetype;
    if (req.file) {
      text = req.file.buffer.toString('utf8');
      filename = req.file.originalname;
      mimetype = req.file.mimetype;
    } else if (typeof req.body === 'string' && req.body.length) {
      text = req.body;
      mimetype = req.headers['content-type'];
    } else if (Array.isArray(req.body) || (req.body && Array.isArray(req.body.tickets))) {
      text = JSON.stringify(req.body);
      mimetype = 'application/json';
    } else {
      return res.status(400).json({ error: 'No file provided. Upload a "file" field or send a raw CSV/JSON/XML body.' });
    }
    const format = detectFormat({ format: req.query.format, filename, mimetype });
    if (!format) return res.status(400).json({ error: 'Could not detect file format. Use ?format=csv|json|xml.' });
    try {
      const summary = importTickets(text, { format, autoClassify: truthy(req.query.auto_classify) });
      logger.log('import', { format, total: summary.total, successful: summary.successful, failed: summary.failed });
      return res.status(summary.successful > 0 ? 201 : 400).json(summary);
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }
  });
});

router.post('/', (req, res) => {
  const body = req.body || {};
  const errors = Ticket.validate(body);
  if (errors.length) return res.status(400).json({ error: 'Validation failed', details: errors });
  const ticket = Ticket.build(body);
  if (truthy(req.query.auto_classify) || truthy(body.auto_classify)) classifyTicket(ticket);
  store.insert(ticket);
  res.status(201).json(ticket);
});

router.get('/', (req, res) => {
  const { category, priority, status, assigned_to: assignedTo, customer_id: customerId, q } = req.query;
  let list = store.all();
  if (category) list = list.filter((t) => t.category === category);
  if (priority) list = list.filter((t) => t.priority === priority);
  if (status) list = list.filter((t) => t.status === status);
  if (assignedTo) list = list.filter((t) => t.assigned_to === assignedTo);
  if (customerId) list = list.filter((t) => t.customer_id === customerId);
  if (q) {
    const needle = String(q).toLowerCase();
    list = list.filter((t) => `${t.subject} ${t.description} ${t.customer_name}`.toLowerCase().includes(needle));
  }
  list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  const total = list.length;
  const limit = Math.min(parseInt(req.query.limit, 10) || 1000, 1000);
  const offset = parseInt(req.query.offset, 10) || 0;
  res.set('X-Total-Count', String(total));
  res.json(list.slice(offset, offset + limit));
});

router.get('/:id', (req, res) => {
  const t = store.get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Ticket not found' });
  res.json(t);
});

router.put('/:id', (req, res) => {
  const t = store.get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Ticket not found' });
  const body = req.body || {};
  const errors = Ticket.validate(body, { partial: true });
  if (errors.length) return res.status(400).json({ error: 'Validation failed', details: errors });
  const overrides = {};
  if (body.category && body.category !== t.category) overrides.category = { from: t.category, to: body.category };
  if (body.priority && body.priority !== t.priority) overrides.priority = { from: t.priority, to: body.priority };
  Ticket.applyUpdate(t, body);
  if (Object.keys(overrides).length && t.classification) {
    t.classification.manual_override = true;
    logger.log('manual_override', { ticket_id: t.id, changes: overrides });
  }
  res.json(t);
});

router.delete('/:id', (req, res) => {
  if (!store.remove(req.params.id)) return res.status(404).json({ error: 'Ticket not found' });
  res.status(204).end();
});

router.post('/:id/auto-classify', (req, res) => {
  const t = store.get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Ticket not found' });
  const result = classifyTicket(t);
  res.json({ ticket_id: t.id, ...result });
});

module.exports = router;
