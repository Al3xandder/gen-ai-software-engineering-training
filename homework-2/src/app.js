'use strict';

const path = require('path');
const express = require('express');
const ticketsRouter = require('./routes/tickets');
const logger = require('./logger');

const app = express();

app.use((req, res, next) => { // permissive CORS so the UI can also be hosted separately
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  res.set('Access-Control-Expose-Headers', 'X-Total-Count');
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});
app.use(express.json({ limit: '5mb' }));
app.use(express.text({ type: ['text/csv', 'application/xml', 'text/xml', 'text/plain'], limit: '5mb' }));

app.use('/tickets', ticketsRouter);
app.get('/decisions', (req, res) => res.json(logger.getAll()));
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body', details: [err.message] });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Payload too large' });
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
