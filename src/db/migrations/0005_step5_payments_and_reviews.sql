CREATE TABLE IF NOT EXISTS "payments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "restaurant_id" uuid NOT NULL REFERENCES "restaurants"("id") ON DELETE CASCADE,
  "table_id" uuid NOT NULL REFERENCES "restaurant_tables"("id") ON DELETE CASCADE,
  "table_session_id" uuid NOT NULL REFERENCES "table_sessions"("id") ON DELETE CASCADE,
  "method" text NOT NULL,
  "status" text DEFAULT 'REQUESTED' NOT NULL,
  "amount" numeric(10, 2) NOT NULL,
  "gateway_ref" text,
  "confirmed_by_staff_id" uuid REFERENCES "staff_members"("id") ON DELETE SET NULL,
  "paid_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_payments_restaurant_status"
  ON "payments" ("restaurant_id", "status", "created_at");

CREATE INDEX IF NOT EXISTS "idx_payments_session"
  ON "payments" ("table_session_id", "created_at");

CREATE TABLE IF NOT EXISTS "reviews" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "restaurant_id" uuid NOT NULL REFERENCES "restaurants"("id") ON DELETE CASCADE,
  "table_id" uuid NOT NULL REFERENCES "restaurant_tables"("id") ON DELETE CASCADE,
  "table_session_id" uuid NOT NULL REFERENCES "table_sessions"("id") ON DELETE CASCADE,
  "rating" integer NOT NULL,
  "comment" text DEFAULT '' NOT NULL,
  "customer_name" text,
  "customer_phone" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "idx_reviews_one_per_session"
  ON "reviews" ("table_session_id");

CREATE INDEX IF NOT EXISTS "idx_reviews_restaurant_created"
  ON "reviews" ("restaurant_id", "created_at");
