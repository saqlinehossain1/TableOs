CREATE TABLE IF NOT EXISTS "menu_categories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "restaurant_id" uuid NOT NULL REFERENCES "restaurants"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_menu_categories_restaurant"
  ON "menu_categories" ("restaurant_id", "sort_order");

CREATE TABLE IF NOT EXISTS "menu_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "restaurant_id" uuid NOT NULL REFERENCES "restaurants"("id") ON DELETE CASCADE,
  "category_id" uuid NOT NULL REFERENCES "menu_categories"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "ingredients" text DEFAULT '' NOT NULL,
  "allergens" text DEFAULT '' NOT NULL,
  "tags" text DEFAULT '' NOT NULL,
  "price" numeric(10, 2) NOT NULL,
  "image_url" text,
  "is_available" boolean DEFAULT true NOT NULL,
  "default_prep_mins" integer DEFAULT 15 NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_menu_items_restaurant_category"
  ON "menu_items" ("restaurant_id", "category_id", "sort_order");

CREATE TABLE IF NOT EXISTS "menu_item_variants" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "restaurant_id" uuid NOT NULL REFERENCES "restaurants"("id") ON DELETE CASCADE,
  "menu_item_id" uuid NOT NULL REFERENCES "menu_items"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "price_delta" numeric(10, 2) DEFAULT '0.00' NOT NULL,
  "is_available" boolean DEFAULT true NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_menu_item_variants_item"
  ON "menu_item_variants" ("menu_item_id", "sort_order");

CREATE TABLE IF NOT EXISTS "restaurant_tables" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "restaurant_id" uuid NOT NULL REFERENCES "restaurants"("id") ON DELETE CASCADE,
  "table_label" text NOT NULL,
  "capacity" integer DEFAULT 4 NOT NULL,
  "qr_token" text NOT NULL UNIQUE,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_restaurant_tables_restaurant"
  ON "restaurant_tables" ("restaurant_id");
