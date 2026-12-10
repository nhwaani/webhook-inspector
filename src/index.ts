import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { secureHeaders } from 'hono/secure-headers';
import { capture } from './routes/capture.ts';
import { api } from './routes/api.ts';
import { dashboardHTML } from './ui/dashboard.ts';

const app = new Hono();

// Global middleware
app.use(logger());
app.use(secureHeaders());
app.use(cors({ origin: (origin) => origin ?? '*', credentials: true }));

// Webhook capture — public, no auth
app.route('/hook', capture);

// API — protected by ADMIN_TOKEN
app.route('/api', api);

// Dashboard — serve the web UI
app.get('/', (c) => {
  const token = process.env.ADMIN_TOKEN || 'not-set';
  return c.html(dashboardHTML(token));
});

// Redirect favicon
app.get('/favicon.ico', (c) => c.status(204));

// 404
app.notFound((c) => c.json({ error: 'not found' }, 404));

// Error handler
app.onError((err, c) => {
  console.error('Unhandled error:', err.message);
  return c.json({ error: 'internal server error' }, 500);
});

export default {
  port: parseInt(process.env.PORT || '8080', 10),
  fetch: app.fetch,
};
