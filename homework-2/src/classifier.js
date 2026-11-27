'use strict';

const logger = require('./logger');

const CATEGORY_KEYWORDS = {
  account_access: ['login', 'log in', 'password', 'reset', '2fa', 'two-factor', 'two factor', 'locked out', "can't access", 'cannot access', 'authentication', 'sign in', 'username', 'account locked'],
  technical_issue: ['error', 'crash', 'crashes', 'exception', 'timeout', 'not working', 'broken', 'freeze', 'slow', 'fails', 'failed', '500', 'bug'],
  billing_question: ['invoice', 'payment', 'refund', 'charge', 'charged', 'billing', 'subscription', 'receipt', 'credit card', 'price', 'overcharged'],
  feature_request: ['feature', 'enhancement', 'suggest', 'suggestion', 'would be nice', 'wish', 'please add', 'request', 'improvement', 'support for'],
  bug_report: ['steps to reproduce', 'reproduce', 'expected', 'actual', 'defect', 'regression', 'repro'],
};

const PRIORITY_KEYWORDS = {
  urgent: ["can't access", 'cannot access', 'critical', 'production down', 'security', 'data loss', 'breach'],
  high: ['important', 'blocking', 'blocker', 'asap', 'urgent', 'immediately'],
  low: ['minor', 'cosmetic', 'suggestion', 'typo', 'nice to have'],
};

// Tie-break order when several categories score equally.
const CATEGORY_ORDER = ['bug_report', 'account_access', 'billing_question', 'technical_issue', 'feature_request'];

function findKeywords(text, list) {
  return list.filter((kw) => text.includes(kw));
}

/**
 * Classify free text into a category and priority.
 * @returns {{category, priority, confidence, reasoning, keywords}}
 */
function classify(subject = '', description = '') {
  const text = `${subject} ${description}`.toLowerCase();

  const found = {};
  let best = null;
  let bestScore = 0;
  let total = 0;
  for (const cat of CATEGORY_ORDER) {
    const hits = findKeywords(text, CATEGORY_KEYWORDS[cat]);
    found[cat] = hits;
    total += hits.length;
    if (hits.length > bestScore) { best = cat; bestScore = hits.length; }
  }
  const category = best || 'other';

  let priority = 'medium';
  let priorityHits = [];
  for (const p of ['urgent', 'high', 'low']) {
    const hits = findKeywords(text, PRIORITY_KEYWORDS[p]);
    if (hits.length) { priority = p; priorityHits = hits; break; }
  }

  const keywords = [...new Set([...(found[category] || []), ...priorityHits])];

  // Confidence: share of keyword hits belonging to the winning category, boosted by evidence volume.
  let categoryConf = 0.3;
  if (best) categoryConf = Math.min(1, (bestScore / total) * 0.6 + Math.min(bestScore, 3) * 0.13);
  const priorityConf = priorityHits.length ? 1 : 0.6;
  const confidence = Math.round(((categoryConf * 0.7) + (priorityConf * 0.3)) * 100) / 100;

  const reasoning = [
    best ? `Category "${category}" matched keywords: ${found[category].join(', ')}.` : 'No category keywords matched; defaulting to "other".',
    priorityHits.length ? `Priority "${priority}" matched keywords: ${priorityHits.join(', ')}.` : 'No priority keywords matched; defaulting to "medium".',
  ].join(' ');

  return { category, priority, confidence, reasoning, keywords };
}

/** Classify a ticket, store the result on it and log the decision. */
function classifyTicket(ticket) {
  const result = classify(ticket.subject, ticket.description);
  ticket.category = result.category;
  ticket.priority = result.priority;
  ticket.classification = { ...result, classified_at: new Date().toISOString(), manual_override: false };
  ticket.updated_at = ticket.classification.classified_at;
  logger.log('auto_classify', { ticket_id: ticket.id, category: result.category, priority: result.priority, confidence: result.confidence });
  return result;
}

module.exports = { classify, classifyTicket };
