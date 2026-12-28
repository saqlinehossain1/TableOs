-- Two orders of one restaurant can never share a number.
CREATE UNIQUE INDEX IF NOT EXISTS "idx_orders_restaurant_number"
  ON "orders" ("restaurant_id", "order_number");

-- Tables that were closed before the whole bill was paid, for the owner to see.
-- Only adds a table.
CREATE TABLE IF NOT EXISTS "unpaid_closings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "restaurant_id" uuid NOT NULL REFERENCES "restaurants"("id") ON DELETE CASCADE,
  "table_id" uuid NOT NULL REFERENCES "restaurant_tables"("id") ON DELETE CASCADE,
  "table_session_id" uuid NOT NULL UNIQUE REFERENCES "table_sessions"("id") ON DELETE CASCADE,
  "staff_id" uuid REFERENCES "staff_members"("id") ON DELETE SET NULL,
  "amount" numeric(10, 2) NOT NULL,
  "reason" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_unpaid_closings_restaurant"
  ON "unpaid_closings" ("restaurant_id", "created_at");
