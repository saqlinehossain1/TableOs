-- A second line of defence inside the database. No row is changed.

-- 1. Row level security without any policy: Supabase's public roles see and
-- change nothing, even if someone grants them a table by mistake. The app signs
-- in as the owner of the tables, so nothing changes for it.
ALTER TABLE "accounts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "restaurants" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "staff_members" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "staff_devices" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "subscription_payments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "menu_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "menu_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "menu_item_variants" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "restaurant_tables" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "table_sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "waiter_calls" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "orders" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "order_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "payments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "signed_out_sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "rate_limits" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "order_requests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "unpaid_closings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "reviews" ENABLE ROW LEVEL SECURITY;
-- The list of migrations that ran. Only migrate.ts makes it.
ALTER TABLE IF EXISTS "_tableos_migrations" ENABLE ROW LEVEL SECURITY;

-- 2. Amounts that can never be right. A refund is a paid payment below zero.
ALTER TABLE "restaurants" DROP CONSTRAINT IF EXISTS "restaurants_vat_check";
ALTER TABLE "restaurants" ADD CONSTRAINT "restaurants_vat_check"
  CHECK (vat_percent between 0 and 100);
ALTER TABLE "restaurants" DROP CONSTRAINT IF EXISTS "restaurants_max_tables_check";
ALTER TABLE "restaurants" ADD CONSTRAINT "restaurants_max_tables_check"
  CHECK (max_tables > 0);
ALTER TABLE "subscription_payments" DROP CONSTRAINT IF EXISTS "subscription_payments_amount_check";
ALTER TABLE "subscription_payments" ADD CONSTRAINT "subscription_payments_amount_check"
  CHECK (amount > 0);
ALTER TABLE "menu_items" DROP CONSTRAINT IF EXISTS "menu_items_price_check";
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_price_check"
  CHECK (price >= 0);
ALTER TABLE "menu_item_variants" DROP CONSTRAINT IF EXISTS "menu_item_variants_price_check";
ALTER TABLE "menu_item_variants" ADD CONSTRAINT "menu_item_variants_price_check"
  CHECK (price_delta >= 0);
ALTER TABLE "orders" DROP CONSTRAINT IF EXISTS "orders_amounts_check";
ALTER TABLE "orders" ADD CONSTRAINT "orders_amounts_check"
  CHECK (subtotal >= 0 and tax_amount >= 0 and total_amount >= 0);
ALTER TABLE "order_items" DROP CONSTRAINT IF EXISTS "order_items_amounts_check";
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_amounts_check"
  CHECK (quantity > 0 and unit_price_snapshot >= 0);
ALTER TABLE "payments" DROP CONSTRAINT IF EXISTS "payments_amount_check";
ALTER TABLE "payments" ADD CONSTRAINT "payments_amount_check"
  CHECK (amount > 0 or (amount < 0 and status = 'PAID'));
ALTER TABLE "unpaid_closings" DROP CONSTRAINT IF EXISTS "unpaid_closings_amount_check";
ALTER TABLE "unpaid_closings" ADD CONSTRAINT "unpaid_closings_amount_check"
  CHECK (amount > 0);
ALTER TABLE "reviews" DROP CONSTRAINT IF EXISTS "reviews_rating_check";
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_rating_check"
  CHECK (rating between 1 and 5);

-- 3. Indexes for columns that point to another table and are searched by the
-- app, or by the database when a dish, menu section or table is deleted. The
-- columns that only say which staff member did something do not need one.
CREATE INDEX IF NOT EXISTS "idx_menu_items_category" ON "menu_items" ("category_id");
CREATE INDEX IF NOT EXISTS "idx_menu_item_variants_restaurant" ON "menu_item_variants" ("restaurant_id");
CREATE INDEX IF NOT EXISTS "idx_order_items_menu_item" ON "order_items" ("menu_item_id");
CREATE INDEX IF NOT EXISTS "idx_order_requests_order" ON "order_requests" ("order_id");
CREATE INDEX IF NOT EXISTS "idx_orders_table" ON "orders" ("table_id");
CREATE INDEX IF NOT EXISTS "idx_payments_table" ON "payments" ("table_id");
CREATE INDEX IF NOT EXISTS "idx_reviews_table" ON "reviews" ("table_id");
CREATE INDEX IF NOT EXISTS "idx_staff_devices_staff" ON "staff_devices" ("staff_id");
CREATE INDEX IF NOT EXISTS "idx_staff_members_account" ON "staff_members" ("account_id");
CREATE INDEX IF NOT EXISTS "idx_staff_members_restaurant" ON "staff_members" ("restaurant_id");
CREATE INDEX IF NOT EXISTS "idx_table_sessions_table" ON "table_sessions" ("table_id");
CREATE INDEX IF NOT EXISTS "idx_unpaid_closings_table" ON "unpaid_closings" ("table_id");
CREATE INDEX IF NOT EXISTS "idx_waiter_calls_table" ON "waiter_calls" ("table_id");
CREATE INDEX IF NOT EXISTS "idx_waiter_calls_session" ON "waiter_calls" ("table_session_id");
