# API Reference

Base URL: `http://localhost:3000`. JSON in/out. Errors: `{"error": "...", "details": ["..."]}`.

## Ticket schema
`id, customer_id, customer_email, customer_name, subject (1-200), description (10-2000), category, priority, status, created_at, updated_at, resolved_at, assigned_to, tags[], metadata{source,browser,device_type}, classification`.
Enums — category: `account_access|technical_issue|billing_question|feature_request|bug_report|other`; priority: `urgent|high|medium|low`; status: `new|in_progress|waiting_customer|resolved|closed`; source: `web_form|email|api|chat|phone`; device_type: `desktop|mobile|tablet`.
`classification`: `{category, priority, confidence(0-1), reasoning, keywords[], classified_at, manual_override}` or `null`.

## Endpoints
| Method | Path | Success | Errors |
|---|---|---|---|
| POST | `/tickets[?auto_classify=true]` | 201 ticket | 400 validation |
| GET | `/tickets?category&priority&status&assigned_to&customer_id&q&limit&offset` | 200 array, `X-Total-Count` | – |
| GET | `/tickets/:id` | 200 | 404 |
| PUT | `/tickets/:id` (partial) | 200 | 400, 404 |
| DELETE | `/tickets/:id` | 204 | 404 |
| POST | `/tickets/import[?format=csv\|json\|xml&auto_classify=true]` | 201 summary | 400 malformed/none imported |
| POST | `/tickets/:id/auto-classify` | 200 result | 404 |
| GET | `/decisions` | 200 decision log | – |

```bash
curl -X POST localhost:3000/tickets -H 'Content-Type: application/json' -d '{"customer_id":"C1","customer_email":"a@b.com","customer_name":"Ann","subject":"Login broken","description":"I cannot log in, password reset fails"}'
curl 'localhost:3000/tickets?category=billing_question&priority=high'
curl localhost:3000/tickets/<id>
curl -X PUT localhost:3000/tickets/<id> -H 'Content-Type: application/json' -d '{"status":"resolved","assigned_to":"agent1"}'
curl -X DELETE localhost:3000/tickets/<id>
curl -X POST localhost:3000/tickets/<id>/auto-classify
curl -F file=@demo/sample_tickets.csv 'localhost:3000/tickets/import?auto_classify=true'
```

### Import summary
```json
{"format":"csv","total":2,"successful":1,"failed":1,"errors":[{"record":1,"errors":["customer_email must be a valid email address"]}],"ids":["..."]}
```
Formats: CSV header `customer_id,customer_email,customer_name,subject,description,tags(;-separated),source,browser,device_type`; JSON array or `{"tickets":[...]}`; XML `<tickets><ticket>…<tags><tag/></tags><metadata>…</metadata></ticket></tickets>`.

### Auto-classify response
```json
{"ticket_id":"…","category":"account_access","priority":"urgent","confidence":0.82,"reasoning":"Category \"account_access\" matched keywords: …","keywords":["login","can't access"]}
```
Manual override: `PUT` a different `category`/`priority`; `classification.manual_override` becomes true and the change is logged.
