# Webhook Inspector — Self-Hosted Request Bin

A self-hosted webhook inspector (like RequestBin / Webhook.site) that runs on Railway. Deploy in one click, create endpoints, and inspect every incoming HTTP request in real time.

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/new/template?template=https://github.com/nhwaani/webhook-inspector&utm_source=github&utm_campaign=webhook-inspector)

## Features

- **Create webhook endpoints** — generate unique URLs for capturing HTTP requests
- **Inspect requests** — view method, headers, query params, and body for every request
- **Real-time updates** — dashboard auto-refreshes every 5 seconds
- **Persistent storage** — all captured requests saved in PostgreSQL
- **Dark theme UI** — clean dashboard, works on mobile
- **One-click deploy** — Postgres included, zero configuration

## Tech Stack

| | |
|---|---|
| **Runtime** | [Bun](https://bun.sh) 1.2+ |
| **Framework** | [Hono](https://hono.dev) 4.x |
| **Database** | [PostgreSQL](https://postgresql.org) via Drizzle ORM |
| **Auth** | Bearer token or JWT session |

## Quick Start

```bash
bun install
cp .env.example .env
# Edit .env with your DATABASE_URL and ADMIN_TOKEN
bun run migrate.ts
bun run src/index.ts
```

## Usage

### 1. Create an endpoint

Open the dashboard, click **+ New Endpoint**, give it a name. Each endpoint gets a unique URL like:

```
https://your-app.railway.app/hook/abc123def456
```

### 2. Send webhooks

Use that URL as your webhook destination in any service — GitHub, Stripe, Zapier, n8n, etc. Requests arrive as:

```
POST https://your-app.railway.app/hook/abc123def456
```

### 3. Inspect requests

Every request is logged with:
- HTTP method and path
- All headers
- Query string parameters
- Request body (JSON, form, text, XML)

Click any captured request to see the full detail.

## API

All API endpoints require `Authorization: Bearer <ADMIN_TOKEN>`.

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/login` | Exchange ADMIN_TOKEN for a JWT session token |
| `GET` | `/api/endpoints` | List all endpoints with request counts |
| `POST` | `/api/endpoints` | Create a new endpoint |
| `DELETE` | `/api/endpoints/:id` | Delete an endpoint and its requests |
| `GET` | `/api/endpoints/:id/requests` | List requests for an endpoint |
| `GET` | `/api/requests/:id` | Get a single request's full detail |
| `DELETE` | `/api/requests/:id` | Delete a captured request |

## Deploy on Railway

1. Click the deploy button:

   [![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/new/template?template=https://github.com/nhwaani/webhook-inspector&utm_source=github&utm_campaign=webhook-inspector)

2. Railway creates the app and a PostgreSQL database
3. Set `ADMIN_TOKEN` in your service variables (generate one with `openssl rand -base64 32`)
4. That's it — open the deployed URL and start capturing

### Manual deploy

1. Fork this repo to your GitHub
2. Create a new Railway project from the repo
3. Add a Postgres database in Railway
4. Set `ADMIN_TOKEN` in the service variables
5. Deploy

## Environment Variables

| Variable | Description | Required | Default |
|---|---|---|---|
| `PORT` | Server port | No | `8080` |
| `DATABASE_URL` | PostgreSQL connection string | Yes | — |
| `ADMIN_TOKEN` | Secret for authenticating to the dashboard | Yes | — |

## License

MIT
