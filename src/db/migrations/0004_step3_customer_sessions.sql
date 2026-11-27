CREATE TABLE IF NOT EXISTS "table_sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "restaurant_id" uuid NOT NULL REFERENCES "restaurants"("id") ON DELETE CASCADE,
  "table_id" uuid NOT NULL REFERENCES "restaurant_tables"("id") ON DELETE CASCADE,
  "session_token" text NOT NULL UNIQUE,
  "status" text DEFAULT 'OPEN_UNVERIFIED' NOT NULL,
  "confirmed_by_staff_id" uuid REFERENCES "staff_members"("id") ON DELETE SET NULL,
  "started_at" timestamp with time zone DEFAULT now() NOT NULL,
  "closed_at" timestamp with time zone
);

CREATE UNIQUE INDEX IF NOT EXISTS "idx_one_active_session_per_table"
  ON "table_sessions" ("table_id")
  WHERE "status" <> 'CLOSED';

CREATE INDEX IF NOT EXISTS "idx_table_sessions_restaurant"
  ON "table_sessions" ("restaurant_id", "status");

CREATE TABLE IF NOT EXISTS "waiter_calls" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "restaurant_id" uuid NOT NULL REFERENCES "restaurants"("id") ON DELETE CASCADE,
  "table_id" uuid NOT NULL REFERENCES "restaurant_tables"("id") ON DELETE CASCADE,
  "table_session_id" uuid NOT NULL REFERENCES "table_sessions"("id") ON DELETE CASCADE,
  "call_type" text DEFAULT 'GENERAL' NOT NULL,
  "status" text DEFAULT 'OPEN' NOT NULL,
  "note" text,
  "resolved_by_staff_id" uuid REFERENCES "staff_members"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "resolved_at" timestamp with time zone
);

CREATE INDEX IF NOT EXISTS "idx_waiter_calls_restaurant_status"
  ON "waiter_calls" ("restaurant_id", "status", "created_at");

CREATE TABLE IF NOT EXISTS "orders" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "restaurant_id" uuid NOT NULL REFERENCES "restaurants"("id") ON DELETE CASCADE,
  "table_id" uuid NOT NULL REFERENCES "restaurant_tables"("id") ON DELETE CASCADE,
  "table_session_id" uuid NOT NULL REFERENCES "table_sessions"("id") ON DELETE CASCADE,
  "order_number" integer NOT NULL,
  "status" text DEFAULT 'PENDING_CONFIRMATION' NOT NULL,
  "estimated_prep_mins" integer,
  "confirmed_by_staff_id" uuid REFERENCES "staff_members"("id") ON DELETE SET NULL,
  "confirmed_at" timestamp with time zone,
  "ready_at" timestamp with time zone,
  "notes" text DEFAULT '' NOT NULL,
  "subtotal" numeric(10, 2) NOT NULL,
  "tax_amount" numeric(10, 2) NOT NULL,
  "total_amount" numeric(10, 2) NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_orders_session"
  ON "orders" ("table_session_id", "created_at");

CREATE INDEX IF NOT EXISTS "idx_orders_restaurant_status"
  ON "orders" ("restaurant_id", "status", "created_at");

CREATE TABLE IF NOT EXISTS "order_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "order_id" uuid NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
  "menu_item_id" uuid REFERENCES "menu_items"("id") ON DELETE SET NULL,
  "name_snapshot" text NOT NULL,
  "variant_name_snapshot" text,
  "unit_price_snapshot" numeric(10, 2) NOT NULL,
  "quantity" integer NOT NULL,
  "special_instructions" text DEFAULT '' NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_order_items_order"
  ON "order_items" ("order_id");
