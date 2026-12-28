-- Phones and tablets that staff may sign in from. Only adds a table.
-- A row starts as a link code (linked_at is null) and becomes a device when
-- the phone uses that code. staff_id is null for a tablet that several people share.
CREATE TABLE IF NOT EXISTS "staff_devices" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "restaurant_id" uuid NOT NULL REFERENCES "restaurants"("id") ON DELETE CASCADE,
  "staff_id" uuid REFERENCES "staff_members"("id") ON DELETE CASCADE,
  "link_code_hash" text UNIQUE,
  "link_expires_at" timestamp with time zone,
  "token_hash" text UNIQUE,
  "label" text DEFAULT '' NOT NULL,
  "linked_at" timestamp with time zone,
  "last_used_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_staff_devices_restaurant"
  ON "staff_devices" ("restaurant_id", "staff_id");
