# Testing Guide

```mermaid
flowchart TB
  P[Performance: 5] --- I[Integration: 5]
  I --- A[API: 11 / Importers: 16]
  A --- U[Unit: model 9 / classifier 10]
```

## Run
```bash
npm test                              # all tests + coverage
npx jest tests/test_categorization    # one suite
```

## Suites (56 tests)
| File | Tests |
|---|---|
| test_ticket_api | 11 |
| test_ticket_model | 9 |
| test_import_csv / json / xml | 6 / 5 / 5 |
| test_categorization | 10 |
| test_integration | 5 |
| test_performance | 5 |

Coverage: statements 96.4%, branches 91.3%, functions 96.2%, lines 99.3% (threshold: >85%). Screenshot: `docs/screenshots/test_coverage.png`.

## Test data
`tests/fixtures/` (copies of `demo/`): `sample_tickets.{csv,json,xml}` (50/20/30), `invalid_tickets.{csv,json}`, `malformed.{csv,json,xml}`.

## Manual checklist
- [ ] `npm start`, open `/`; list shows tickets after import
- [ ] Filter by category, priority, status, search
- [ ] Create ticket with invalid email → client error shown
- [ ] Create with "Auto-classify" ticked; edit and override category
- [ ] Import each sample and each invalid/malformed file; summary/errors shown
- [ ] Detail view → Auto-classify shows confidence/reasoning; delete works
- [ ] Resize to phone width; layout stays usable

## Benchmarks (thresholds asserted in tests)
| Scenario | Limit |
|---|---|
| Import 50-row CSV | < 1000 ms |
| Import 1000-row CSV | < 3000 ms |
| Classify 5000 texts | < 1500 ms |
| 50 concurrent creates | < 2000 ms |
| Filter over 1000 tickets | < 500 ms |
