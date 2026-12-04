'use strict';
const path = require('path');
const fs = require('fs');

const fixture = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8');
const fixturePath = (name) => path.join(__dirname, 'fixtures', name);
const valid = (over = {}) => ({
  customer_id: 'C-1',
  customer_email: 'jane@example.com',
  customer_name: 'Jane Doe',
  subject: 'Cannot login',
  description: 'I cannot log in to my account at all.',
  ...over,
});
module.exports = { fixture, fixturePath, valid };
