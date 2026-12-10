import { Hono } from 'hono';
import { verify } from 'hono/jwt';
import { desc, eq, sql } from 'drizzle-orm';
import { db, schema } from '../db/index.ts';
import { sign } from 'hono/jwt';

export const api = new Hono();

// Auth middleware — checks Bearer token against ADMIN_TOKEN or JWT
api.use('/', async (c, next) => {
  const secret = process.env.ADMIN_TOKEN;
  if (!secret) {
    c.status(500);
    return c.json({ error: 'ADMIN_TOKEN not configured' });
  }

  const header = c.req.header('Authorization');
  if (!header || !header.startsWith('Bearer ')) {
    c.status(401);
    return c.json({ error: 'unauthorized' });
  }

  const token = header.slice(7);
  if (token === secret) {
    return next();
  }

  try {
    const { payload } = await verify(token, secret);
    if (payload && payload.sub) {
      return next();
    }
  } catch {
    // not a valid JWT
  }

  c.status(401);
  return c.json({ error: 'unauthorized' });
});

// Generate JWT session token from ADMIN_TOKEN
api.post('/login', async (c) => {
  const secret = process.env.ADMIN_TOKEN!;
  const body = await c.req.json<{ token: string }>();
  if (body.token === secret) {
    const jwt = await sign({ sub: 'admin', exp: Math.floor(Date.now() / 1000) + 86400 * 30 }, secret);
    return c.json({ token: jwt });
  }
  c.status(401);
  return c.json({ error: 'unauthorized' });
});

// List all endpoints with request counts
api.get('/endpoints', async (c) => {
  const rows = await db
    .select({
      id: schema.endpoints.id,
      slug: schema.endpoints.slug,
      name: schema.endpoints.name,
      createdAt: schema.endpoints.createdAt,
      requestCount: sql<number>`(SELECT COUNT(*) FROM ${schema.capturedRequests} WHERE ${schema.capturedRequests.endpointId} = ${schema.endpoints.id})`,
    })
    .from(schema.endpoints)
    .orderBy(desc(schema.endpoints.createdAt));
  return c.json(rows);
});

// Create a new webhook endpoint
api.post('/endpoints', async (c) => {
  const body = await c.req.json<{ name?: string }>();
  const slug = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  const [ep] = await db
    .insert(schema.endpoints)
    .values({ slug, name: body.name || slug })
    .returning();
  c.status(201);
  return c.json(ep);
});

// Delete an endpoint (requests cascade-deleted)
api.delete('/endpoints/:id', async (c) => {
  const id = parseInt(c.req.param('id')!, 10);
  await db.delete(schema.endpoints).where(eq(schema.endpoints.id, id));
  return c.json({ ok: true });
});

// List captured requests for an endpoint
api.get('/endpoints/:id/requests', async (c) => {
  const id = parseInt(c.req.param('id')!, 10);
  const rows = await db
    .select()
    .from(schema.capturedRequests)
    .where(eq(schema.capturedRequests.endpointId, id))
    .orderBy(desc(schema.capturedRequests.capturedAt))
    .limit(100);
  return c.json(rows);
});

// Get single captured request detail
api.get('/requests/:id', async (c) => {
  const id = parseInt(c.req.param('id')!, 10);
  const [req] = await db
    .select()
    .from(schema.capturedRequests)
    .where(eq(schema.capturedRequests.id, id))
    .limit(1);

  if (!req) {
    c.status(404);
    return c.json({ error: 'request not found' });
  }
  return c.json(req);
});

// Delete a captured request
api.delete('/requests/:id', async (c) => {
  const id = parseInt(c.req.param('id')!, 10);
  await db.delete(schema.capturedRequests).where(eq(schema.capturedRequests.id, id));
  return c.json({ ok: true });
});
