# 🎧 Homework 2: Intelligent Customer Support System

> **Student Name**: Alex Derkach
> **AI Tools Used**: Claude Code (claude-mem memory plugin)

Support-ticket management system: REST API (Node.js/Express) with CSV/JSON/XML bulk import, keyword-based auto-classification, and a plain HTML/JS agent front-end.

## Features
- CRUD for tickets with full validation (email, lengths, enums)
- Bulk import from CSV / JSON / XML with per-record error summary
- Auto-classification (category, priority, confidence, reasoning, keywords), optional on create, manual override, decision log
- Filtering by category, priority, status, free text
- Responsive web UI served by the API at `/`

## Architecture
```mermaid
flowchart LR
  UI[Browser UI /public] -->|REST| R[Express routes]
  R --> M[Ticket model & validation]
  R --> I[Importers csv/json/xml]
  R --> C[Classifier]
  I --> M
  M --> S[(In-memory store)]
  C --> S
  C --> L[Decision log]
```

## Setup & run
```bash
cd homework-2
npm install
npm start            # http://localhost:3000 (PORT env var overrides)
```
Open http://localhost:3000 for the UI. Try importing `demo/sample_tickets.csv` (50), `sample_tickets.json` (20) or `sample_tickets.xml` (30) via **Import…**. Regenerate samples with `npm run seed`.

## Tests
```bash
npm test             # jest + supertest, prints coverage
```
56 tests across 8 suites; coverage ≈ 96% statements / 91% branches (`docs/screenshots/test_coverage.png`).

## Project structure
```
src/        app.js, server.js, classifier.js, store.js, logger.js, constants.js
  models/   ticket.js (validation, build, update)
  importers/ csv.js json.js xml.js index.js
  routes/   tickets.js
public/     index.html, app.js, style.css (front-end)
tests/      *.test.js + fixtures/
demo/       sample + invalid data files
scripts/    generate-samples.js
docs/       API_REFERENCE.md ARCHITECTURE.md TESTING_GUIDE.md memory-setup.md screenshots/
```
More: [API_REFERENCE](docs/API_REFERENCE.md) · [ARCHITECTURE](docs/ARCHITECTURE.md) · [TESTING_GUIDE](docs/TESTING_GUIDE.md)

## Memory plugin
Used **claude-mem** (Claude Code). Install: `/plugin marketplace add thedotmack/claude-mem && /plugin install claude-mem`. Five durable HW2 entries were saved (stack/run commands, model constraints, endpoint map, classification heuristics, pitfalls) and can be searched in later sessions with `search`/`get_observations`. Details, honest limits and reproduction steps: [docs/memory-setup.md](docs/memory-setup.md).
