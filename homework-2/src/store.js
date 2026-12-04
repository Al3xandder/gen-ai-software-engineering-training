'use strict';

// Simple in-memory ticket store.
const tickets = new Map();

module.exports = {
  insert(ticket) { tickets.set(ticket.id, ticket); return ticket; },
  get(id) { return tickets.get(id) || null; },
  all() { return Array.from(tickets.values()); },
  remove(id) { return tickets.delete(id); },
  clear() { tickets.clear(); },
  size() { return tickets.size; },
};
