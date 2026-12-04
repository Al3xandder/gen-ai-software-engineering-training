# 🏦 Homework 1: Banking Transactions API

> **Student Name**: Alex Derkach
> **Date Submitted**: 2026-11-26
> **AI Tools Used**: Claude Code

## 📋 Project Overview

A minimal REST API for banking transactions, written in Node.js (18+) with **no runtime dependencies** (built-in `http` module) and in-memory storage.

### Features
- **Task 1 – Core API**: `POST /transactions`, `GET /transactions`, `GET /transactions/:id`, `GET /accounts/:accountId/balance`. Status codes 200/201/400/404 (plus 405/429).
- **Task 2 – Validation**: positive amount with max 2 decimals, `ACC-XXXXX` account format (5 alphanumerics), ISO 4217 currency whitelist, `type` enum. Errors use `{"error":"Validation failed","details":[{field,message}]}`.
- **Task 3 – Filtering** on `GET /transactions`: `accountId`, `type`, `from`, `to` (inclusive; a date-only `to` covers the whole day), all combinable.
- **Task 4 – Extras** (three of the options): **A** `GET /accounts/:id/summary`, **C** `GET /transactions/export?format=csv` (honours the same filters), **D** rate limiting, 100 req/min/IP → `429` with `Retry-After`.

### Architecture decisions
```
src/
  index.js                 entry point
  app.js                   router + error handling + rate limiting
  rateLimiter.js           fixed-window per-IP limiter
  routes/                  transactions.js, accounts.js (handlers)
  validators/              transactionValidator.js
  models/store.js          in-memory store + balance calculation
  utils/                   helpers.js, currencies.js
test/api.test.js           node:test integration tests
demo/                      run.sh, sample-requests.sh, sample-data.json
```
- **Zero dependencies**: nothing to install, tests use `node:test`.
- **Required fields by type**: `deposit` needs `toAccount`; `withdrawal` needs `fromAccount`; `transfer` needs both (and they must differ).
- **Balance** is computed from `completed` transactions, per currency (no FX), in cents to avoid float drift.
- **Insufficient funds**: withdrawals/transfers exceeding the balance are rejected with `400` (the spec lists no 422). Created transactions are `completed`.
- **CSV export** neutralises formula-injection prefixes (`= + - @`).
- Rate limiting is keyed on the socket address (does not trust `X-Forwarded-For`).

## ⚠️ Notes
Screenshots in `docs/screenshots/` still need to be captured manually (AI prompts, running API, sample requests).
