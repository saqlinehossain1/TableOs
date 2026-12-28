-- The tables from before there were migration files, so that an empty database
-- can be built from this folder alone. On a database that has them already,
-- every line here does nothing.
DO $$ BEGIN
  CREATE TYPE "global_role" AS ENUM ('SUPER_ADMIN', 'USER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE "subscription_plan" AS ENUM ('TRIAL', 'BASIC', 'PRO');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE "subscription_status" AS ENUM ('PENDING_APPROVAL', 'ACTIVE', 'SUSPENDED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE "staff_role" AS ENUM ('OWNER', 'MANAGER', 'WAITER', 'KITCHEN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "accounts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" text NOT NULL,
  "password_hash" text NOT NULL,
  "full_name" text NOT NULL,
  "global_role" "global_role" DEFAULT 'USER' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "accounts_email_unique" UNIQUE ("email")
);

CREATE TABLE IF NOT EXISTS "restaurants" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "phone" text NOT NULL,
  "address" text NOT NULL,
  "owner_account_id" uuid NOT NULL
    CONSTRAINT "restaurants_owner_account_id_accounts_id_fk"
    REFERENCES "accounts"("id") ON DELETE RESTRICT,
  "accent_color" text DEFAULT '#EA580C' NOT NULL,
  "logo_url" text,
  "wifi_ssid" text,
  "wifi_password_enc" text,
  "google_review_url" text,
  "vat_percent" numeric(5, 2) DEFAULT '0.00' NOT NULL,
  "floor_layout" jsonb,
  "subscription_plan" "subscription_plan" DEFAULT 'TRIAL' NOT NULL,
  "subscription_status" "subscription_status" DEFAULT 'PENDING_APPROVAL' NOT NULL,
  "max_tables" integer DEFAULT 10 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "restaurants_slug_unique" UNIQUE ("slug")
);

CREATE TABLE IF NOT EXISTS "staff_members" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "restaurant_id" uuid NOT NULL
    CONSTRAINT "staff_members_restaurant_id_restaurants_id_fk"
    REFERENCES "restaurants"("id") ON DELETE CASCADE,
  "account_id" uuid
    CONSTRAINT "staff_members_account_id_accounts_id_fk"
    REFERENCES "accounts"("id") ON DELETE SET NULL,
  "name" text NOT NULL,
  "role" "staff_role" NOT NULL,
  "pin_hash" text,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "actor_account_id" uuid NOT NULL
    CONSTRAINT "audit_logs_actor_account_id_accounts_id_fk"
    REFERENCES "accounts"("id") ON DELETE RESTRICT,
  "target_restaurant_id" uuid
    CONSTRAINT "audit_logs_target_restaurant_id_restaurants_id_fk"
    REFERENCES "restaurants"("id") ON DELETE SET NULL,
  "action" text NOT NULL,
  "metadata" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
