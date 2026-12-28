-- Only adds three empty tables. Nothing that exists is changed.

-- Sessions that were signed out before they ran out, so a copied cookie stops
-- working too. A row can go once its session would have ended anyway.
CREATE TABLE IF NOT EXISTS "signed_out_sessions" (
  "id" uuid PRIMARY KEY NOT NULL,
  "expires_at" timestamp with time zone NOT NULL
);

-- Wrong sign-in tries, counted for all servers together. The key is a hash, so
-- no email or address is kept here.
CREATE TABLE IF NOT EXISTS "rate_limits" (
  "key" text PRIMARY KEY NOT NULL,
  "count" integer NOT NULL,
  "reset_at" timestamp with time zone NOT NULL
);

-- Which order a phone's request became, so a second try gives the same order.
CREATE TABLE IF NOT EXISTS "order_requests" (
  "table_session_id" uuid NOT NULL REFERENCES "table_sessions"("id") ON DELETE CASCADE,
  "request_id" uuid NOT NULL,
  "order_id" uuid NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
  CONSTRAINT "order_requests_pkey" PRIMARY KEY ("table_session_id", "request_id")
);
