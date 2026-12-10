import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

async function run() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL is required');
    process.exit(1);
  }

  const queryClient = postgres(url, { max: 1 });
  const db = drizzle(queryClient);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS endpoints (
      id SERIAL PRIMARY KEY,
      slug VARCHAR(32) NOT NULL UNIQUE,
      name VARCHAR(255) NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS captured_requests (
      id SERIAL PRIMARY KEY,
      endpoint_id INTEGER NOT NULL REFERENCES endpoints(id) ON DELETE CASCADE,
      method VARCHAR(10) NOT NULL,
      path TEXT NOT NULL,
      headers JSONB NOT NULL,
      query JSONB NOT NULL,
      body TEXT,
      source_ip VARCHAR(45),
      captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_captured_endpoint_id ON captured_requests(endpoint_id);
    CREATE INDEX IF NOT EXISTS idx_captured_at ON captured_requests(captured_at DESC);
  `);

  console.log('Migration complete');
  await queryClient.end();
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
