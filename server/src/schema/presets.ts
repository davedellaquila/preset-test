import { pgTable, text, timestamp, jsonb, unique } from 'drizzle-orm/pg-core';
import { appSchema, users } from './users';

export const presets = appSchema.table('presets', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  configuration: jsonb('configuration').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  uniqueUserPresetName: unique().on(table.user_id, table.name),
}));

export type Preset = typeof presets.$inferSelect;
export type NewPreset = typeof presets.$inferInsert;

