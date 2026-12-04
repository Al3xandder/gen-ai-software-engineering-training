# Architecture

```mermaid
flowchart TB
  subgraph Client
    UI[public/ HTML+JS]
  end
  subgraph Server[Express app]
    APP[app.js: CORS, body parsers, errors] --> RT[routes/tickets.js]
    RT --> MOD[models/ticket.js]
    RT --> IMP[importers/*]
    RT --> CLS[classifier.js]
    IMP --> MOD
  end
  UI --> APP
  MOD --> ST[(store.js Map)]
  CLS --> LOG[logger.js]
```

## Components
- **routes/tickets.js** – HTTP layer, status codes, multipart (multer, memory, 5 MB cap).
- **models/ticket.js** – validation, ticket construction, partial updates.
- **importers** – parse → raw objects; shared validation reports per-record errors.
- **classifier.js** – keyword scoring; returns category, priority, confidence, reasoning, keywords.
- **store.js / logger.js** – in-memory persistence and decision log.

## Import flow
```mermaid
sequenceDiagram
  Client->>Routes: POST /tickets/import (file)
  Routes->>Importers: detect format, parse
  Importers-->>Routes: records / parse error
  loop each record
    Routes->>Model: validate
    Model-->>Routes: errors or ok
    Routes->>Classifier: classify (if auto_classify)
    Routes->>Store: insert
  end
  Routes-->>Client: 201 summary (or 400)
```

## Classification flow
```mermaid
sequenceDiagram
  Client->>Routes: POST /tickets/:id/auto-classify
  Routes->>Store: get ticket
  Routes->>Classifier: classify(subject, description)
  Classifier->>Logger: log decision
  Routes-->>Client: category, priority, confidence, reasoning, keywords
```

## Decisions & trade-offs
- In-memory store: simple, fast, lost on restart (swap `store.js` for a DB).
- Keyword heuristics: transparent and testable, but no semantic understanding; confidence is heuristic, not probabilistic.
- Partial-success import: valid rows are kept; 201 if any succeed.
- Plain JS UI: no build step; served by the API.

## Security & performance
- Input validated server-side; UI escapes all rendered values (XSS); 5 MB upload/body limits; JSON parse errors handled.
- CORS is open (`*`) for demo — restrict in production; no authentication (out of scope).
- 1000-row import and filtering complete well under 1 s (see TESTING_GUIDE).
