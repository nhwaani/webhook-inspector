import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db/index.ts';

export const capture = new Hono();

// Capture any inbound webhook at /hook/:slug
capture.all('/:slug', async (c) => {
  const slug = c.req.param('slug')!;
  const method = c.req.method;

  const [ep] = await db
    .select()
    .from(schema.endpoints)
    .where(eq(schema.endpoints.slug, slug))
    .limit(1);

  if (!ep) {
    c.status(404);
    return c.json({ error: `unknown endpoint '${slug}'` });
  }

  // Collect request data
  const headers: Record<string, string> = {};
  c.req.raw.headers.forEach((v: string, k: string) => { headers[k] = v; });

  const query: Record<string, string> = {};
  const url = c.req.url;
  const qIdx = url.indexOf('?');
  if (qIdx >= 0) {
    new URLSearchParams(url.slice(qIdx + 1)).forEach((v, k) => { query[k] = v; });
  }

  // Read body for supported content types
  let body: string | undefined;
  const ct = c.req.header('Content-Type') || '';
  if (ct && (ct.includes('json') || ct.includes('text') || ct.includes('form') || ct.includes('xml'))) {
    body = await c.req.text();
  }

  await db.insert(schema.capturedRequests).values({
    endpointId: ep.id,
    method,
    path: '/',
    headers,
    query,
    body,
    sourceIp: c.req.header('X-Forwarded-For') ?? c.req.header('CF-Connecting-IP') ?? '',
  });

  return c.json({ ok: true, slug: ep.slug, name: ep.name });
});
