-- When a plan ends, and the payments owners report. Only adds things.
-- Restaurants from before this keep a null end date, which means no end.
ALTER TABLE "restaurants" ADD COLUMN IF NOT EXISTS "plan_ends_at" timestamp with time zone;

CREATE TABLE IF NOT EXISTS "subscription_payments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "restaurant_id" uuid NOT NULL REFERENCES "restaurants"("id") ON DELETE CASCADE,
  "plan" "subscription_plan" NOT NULL,
  "amount" numeric(10, 2) NOT NULL,
  "method" text NOT NULL,
  "trx_id" text NOT NULL,
  "sender_phone" text NOT NULL,
  "status" text DEFAULT 'PENDING' NOT NULL,
  "paid_until" timestamp with time zone,
  "reviewed_by_account_id" uuid REFERENCES "accounts"("id") ON DELETE SET NULL,
  "reviewed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_subscription_payments_restaurant"
  ON "subscription_payments" ("restaurant_id", "created_at");

-- One payment to check per restaurant, and a TrxID counts only once anywhere.
CREATE UNIQUE INDEX IF NOT EXISTS "idx_subscription_payments_one_pending"
  ON "subscription_payments" ("restaurant_id") WHERE "status" = 'PENDING';

CREATE UNIQUE INDEX IF NOT EXISTS "idx_subscription_payments_trx"
  ON "subscription_payments" ("trx_id") WHERE "status" <> 'REJECTED';
