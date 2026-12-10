import { integer, jsonb, pgTable, serial, text, timestamp, varchar } from 'drizzle-orm/pg-core';

export const endpoints = pgTable('endpoints', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 32 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Endpoint = typeof endpoints.$inferSelect;
export type NewEndpoint = typeof endpoints.$inferInsert;

export const capturedRequests = pgTable('captured_requests', {
  id: serial('id').primaryKey(),
  endpointId: integer('endpoint_id').notNull().references(() => endpoints.id, { onDelete: 'cascade' }),
  method: varchar('method', { length: 10 }).notNull(),
  path: text('path').notNull(),
  headers: jsonb('headers').notNull(),
  query: jsonb('query').notNull(),
  body: text('body'),
  sourceIp: varchar('source_ip', { length: 45 }),
  capturedAt: timestamp('captured_at', { withTimezone: true }).defaultNow().notNull(),
});

export type CapturedRequest = typeof capturedRequests.$inferSelect;
