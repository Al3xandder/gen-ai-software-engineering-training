# ▶️ How to Run the Application

Requires Node.js 18+. No `npm install` needed.

```bash
cd homework-1
npm start            # or ./demo/run.sh  (PORT env var overrides 3000)
```

In another terminal:

```bash
./demo/sample-requests.sh
```

Run the tests:

```bash
npm test
```

Endpoints: `POST/GET /transactions`, `GET /transactions/:id`, `GET /transactions/export?format=csv`, `GET /accounts/:accountId/balance`, `GET /accounts/:accountId/summary`.
