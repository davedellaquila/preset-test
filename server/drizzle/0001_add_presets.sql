CREATE SCHEMA IF NOT EXISTS "app";

CREATE TABLE IF NOT EXISTS "app"."presets" (
  "id" text PRIMARY KEY,
  "user_id" text NOT NULL REFERENCES "app"."users"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "configuration" jsonb NOT NULL,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now(),
  UNIQUE("user_id", "name")
);

