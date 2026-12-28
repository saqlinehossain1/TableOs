import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { FloorLayoutData } from "@/lib/floor-layout";

// Changes to the database go into a new file in ./migrations. A test checks that
// those files and this one describe the same tables and indexes.
export const globalRoleEnum = pgEnum("global_role", ["SUPER_ADMIN", "USER"]);

export const subscriptionPlanEnum = pgEnum("subscription_plan", [
  "TRIAL",
  "BASIC",
  "PRO",
]);

export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "PENDING_APPROVAL",
  "ACTIVE",
  "SUSPENDED",
  "REJECTED",
]);

export const staffRoleEnum = pgEnum("staff_role", [
  "OWNER",
  "MANAGER",
  "WAITER",
  "KITCHEN",
]);

export const accounts = pgTable("accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull(),
  globalRole: globalRoleEnum("global_role").notNull().default("USER"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const restaurants = pgTable("restaurants", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  ownerAccountId: uuid("owner_account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "restrict" }),
  accentColor: text("accent_color").notNull().default("#EA580C"),
  logoUrl: text("logo_url"),
  wifiSsid: text("wifi_ssid"),
  wifiPasswordEnc: text("wifi_password_enc"),
  googleReviewUrl: text("google_review_url"),
  vatPercent: numeric("vat_percent", { precision: 5, scale: 2 })
    .notNull()
    .default("0.00"),
  floorLayout: jsonb("floor_layout").$type<FloorLayoutData>(),
  subscriptionPlan: subscriptionPlanEnum("subscription_plan")
    .notNull()
    .default("TRIAL"),
  subscriptionStatus: subscriptionStatusEnum("subscription_status")
    .notNull()
    .default("PENDING_APPROVAL"),
  maxTables: integer("max_tables").notNull().default(10),
  /** Null means the plan has no end date. */
  planEndsAt: timestamp("plan_ends_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, () => [
  check("restaurants_vat_check", sql`vat_percent between 0 and 100`),
  check("restaurants_max_tables_check", sql`max_tables > 0`),
]);

export const staffMembers = pgTable("staff_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  accountId: uuid("account_id").references(() => accounts.id, {
    onDelete: "set null",
  }),
  name: text("name").notNull(),
  role: staffRoleEnum("role").notNull(),
  pinHash: text("pin_hash"),
  pinEncrypted: text("pin_encrypted"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("idx_staff_members_account").on(t.accountId),
  index("idx_staff_members_restaurant").on(t.restaurantId),
]);

/**
 * A phone or tablet that may sign in with a PIN. The row starts as a link code
 * and becomes a device once linkedAt is set. No staffId means a shared tablet.
 */
export const staffDevices = pgTable("staff_devices", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  staffId: uuid("staff_id").references(() => staffMembers.id, {
    onDelete: "cascade",
  }),
  linkCodeHash: text("link_code_hash").unique("staff_devices_link_code_hash_key"),
  linkExpiresAt: timestamp("link_expires_at", { withTimezone: true }),
  tokenHash: text("token_hash").unique("staff_devices_token_hash_key"),
  label: text("label").notNull().default(""),
  linkedAt: timestamp("linked_at", { withTimezone: true }),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("idx_staff_devices_restaurant").on(t.restaurantId, t.staffId),
  index("idx_staff_devices_staff").on(t.staffId),
]);

/** Payments for a TableOS plan. Guests' payments are in `payments`. */
export const subscriptionPayments = pgTable("subscription_payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  plan: subscriptionPlanEnum("plan").notNull(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  method: text("method").notNull(),
  trxId: text("trx_id").notNull(),
  senderPhone: text("sender_phone").notNull(),
  /** PENDING, CONFIRMED or REJECTED. */
  status: text("status").notNull().default("PENDING"),
  paidUntil: timestamp("paid_until", { withTimezone: true }),
  reviewedByAccountId: uuid("reviewed_by_account_id").references(
    () => accounts.id,
    { onDelete: "set null" },
  ),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("idx_subscription_payments_restaurant").on(t.restaurantId, t.createdAt),
  uniqueIndex("idx_subscription_payments_one_pending").on(t.restaurantId)
    .where(sql`status = 'PENDING'`),
  uniqueIndex("idx_subscription_payments_trx").on(t.trxId)
    .where(sql`status <> 'REJECTED'`),
  check("subscription_payments_amount_check", sql`amount > 0`),
]);

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorAccountId: uuid("actor_account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "restrict" }),
  targetRestaurantId: uuid("target_restaurant_id").references(
    () => restaurants.id,
    { onDelete: "set null" },
  ),
  action: text("action").notNull(),
  metadata: text("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const menuCategories = pgTable("menu_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("idx_menu_categories_restaurant").on(t.restaurantId, t.sortOrder),
]);

export const menuItems = pgTable("menu_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id")
    .notNull()
    .references(() => menuCategories.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  ingredients: text("ingredients").notNull().default(""),
  allergens: text("allergens").notNull().default(""),
  tags: text("tags").notNull().default(""),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  imageUrl: text("image_url"),
  isAvailable: boolean("is_available").notNull().default(true),
  defaultPrepMins: integer("default_prep_mins").notNull().default(15),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("idx_menu_items_restaurant_category").on(t.restaurantId, t.categoryId, t.sortOrder),
  index("idx_menu_items_category").on(t.categoryId),
  check("menu_items_price_check", sql`price >= 0`),
]);

export const menuItemVariants = pgTable("menu_item_variants", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  menuItemId: uuid("menu_item_id")
    .notNull()
    .references(() => menuItems.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  priceDelta: numeric("price_delta", { precision: 10, scale: 2 })
    .notNull()
    .default("0.00"),
  isAvailable: boolean("is_available").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
}, (t) => [
  index("idx_menu_item_variants_item").on(t.menuItemId, t.sortOrder),
  index("idx_menu_item_variants_restaurant").on(t.restaurantId),
  check("menu_item_variants_price_check", sql`price_delta >= 0`),
]);

export const restaurantTables = pgTable("restaurant_tables", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  tableLabel: text("table_label").notNull(),
  capacity: integer("capacity").notNull().default(4),
  qrToken: text("qr_token").notNull().unique("restaurant_tables_qr_token_key"),
  posX: integer("pos_x").notNull().default(12),
  posY: integer("pos_y").notNull().default(15),
  tableType: text("table_type").notNull().default("REGULAR"),
  shape: text("shape").notNull().default("SQUARE"),
  isReserved: boolean("is_reserved").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("idx_restaurant_tables_restaurant").on(t.restaurantId),
]);

export const tableSessions = pgTable("table_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  tableId: uuid("table_id")
    .notNull()
    .references(() => restaurantTables.id, { onDelete: "cascade" }),
  sessionToken: text("session_token").notNull().unique("table_sessions_session_token_key"),
  status: text("status").notNull().default("OPEN_UNVERIFIED"),
  confirmedByStaffId: uuid("confirmed_by_staff_id").references(
    () => staffMembers.id,
    { onDelete: "set null" },
  ),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
}, (t) => [
  uniqueIndex("idx_one_active_session_per_table").on(t.tableId)
    .where(sql`status <> 'CLOSED'`),
  index("idx_table_sessions_restaurant").on(t.restaurantId, t.status),
  index("idx_table_sessions_table").on(t.tableId),
]);

export const waiterCalls = pgTable("waiter_calls", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  tableId: uuid("table_id")
    .notNull()
    .references(() => restaurantTables.id, { onDelete: "cascade" }),
  tableSessionId: uuid("table_session_id")
    .notNull()
    .references(() => tableSessions.id, { onDelete: "cascade" }),
  callType: text("call_type").notNull().default("GENERAL"),
  status: text("status").notNull().default("OPEN"),
  note: text("note"),
  resolvedByStaffId: uuid("resolved_by_staff_id").references(
    () => staffMembers.id,
    { onDelete: "set null" },
  ),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
}, (t) => [
  index("idx_waiter_calls_restaurant_status").on(t.restaurantId, t.status, t.createdAt),
  index("idx_waiter_calls_table").on(t.tableId),
  index("idx_waiter_calls_session").on(t.tableSessionId),
]);

export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  tableId: uuid("table_id")
    .notNull()
    .references(() => restaurantTables.id, { onDelete: "cascade" }),
  tableSessionId: uuid("table_session_id")
    .notNull()
    .references(() => tableSessions.id, { onDelete: "cascade" }),
  orderNumber: integer("order_number").notNull(),
  status: text("status").notNull().default("PENDING_CONFIRMATION"),
  estimatedPrepMins: integer("estimated_prep_mins"),
  confirmedByStaffId: uuid("confirmed_by_staff_id").references(
    () => staffMembers.id,
    { onDelete: "set null" },
  ),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  readyAt: timestamp("ready_at", { withTimezone: true }),
  notes: text("notes").notNull().default(""),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
  taxAmount: numeric("tax_amount", { precision: 10, scale: 2 }).notNull(),
  totalAmount: numeric("total_amount", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("idx_orders_session").on(t.tableSessionId, t.createdAt),
  index("idx_orders_restaurant_status").on(t.restaurantId, t.status, t.createdAt),
  uniqueIndex("idx_orders_restaurant_number").on(t.restaurantId, t.orderNumber),
  index("idx_orders_table").on(t.tableId),
  check("orders_amounts_check", sql`subtotal >= 0 and tax_amount >= 0 and total_amount >= 0`),
]);

export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  menuItemId: uuid("menu_item_id").references(() => menuItems.id, {
    onDelete: "set null",
  }),
  nameSnapshot: text("name_snapshot").notNull(),
  variantNameSnapshot: text("variant_name_snapshot"),
  unitPriceSnapshot: numeric("unit_price_snapshot", {
    precision: 10,
    scale: 2,
  }).notNull(),
  quantity: integer("quantity").notNull(),
  specialInstructions: text("special_instructions").notNull().default(""),
}, (t) => [
  index("idx_order_items_order").on(t.orderId),
  index("idx_order_items_menu_item").on(t.menuItemId),
  check("order_items_amounts_check", sql`quantity > 0 and unit_price_snapshot >= 0`),
]);

export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  tableId: uuid("table_id")
    .notNull()
    .references(() => restaurantTables.id, { onDelete: "cascade" }),
  tableSessionId: uuid("table_session_id")
    .notNull()
    .references(() => tableSessions.id, { onDelete: "cascade" }),
  method: text("method").notNull(),
  status: text("status").notNull().default("REQUESTED"),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  gatewayRef: text("gateway_ref"),
  confirmedByStaffId: uuid("confirmed_by_staff_id").references(
    () => staffMembers.id,
    { onDelete: "set null" },
  ),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("idx_payments_restaurant_status").on(t.restaurantId, t.status, t.createdAt),
  index("idx_payments_session").on(t.tableSessionId, t.createdAt),
  index("idx_payments_table").on(t.tableId),
  check("payments_amount_check", sql`amount > 0 or (amount < 0 and status = 'PAID')`),
]);

/** Sessions that were signed out before they ran out. */
export const signedOutSessions = pgTable("signed_out_sessions", {
  id: uuid("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/** Wrong sign-in tries of all servers together. The key is a hash. */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

/** Which order a phone's request became, so a second try gives the same one. */
export const orderRequests = pgTable("order_requests", {
  tableSessionId: uuid("table_session_id")
    .notNull()
    .references(() => tableSessions.id, { onDelete: "cascade" }),
  requestId: uuid("request_id").notNull(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
}, (t) => [
  primaryKey({ name: "order_requests_pkey", columns: [t.tableSessionId, t.requestId] }),
  index("idx_order_requests_order").on(t.orderId),
]);

/** A table that was closed before the whole bill was paid. */
export const unpaidClosings = pgTable("unpaid_closings", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  tableId: uuid("table_id")
    .notNull()
    .references(() => restaurantTables.id, { onDelete: "cascade" }),
  tableSessionId: uuid("table_session_id")
    .notNull()
    .unique("unpaid_closings_table_session_id_key")
    .references(() => tableSessions.id, { onDelete: "cascade" }),
  staffId: uuid("staff_id").references(() => staffMembers.id, {
    onDelete: "set null",
  }),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  /** GUEST_LEFT, FREE or OTHER. */
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("idx_unpaid_closings_restaurant").on(t.restaurantId, t.createdAt),
  index("idx_unpaid_closings_table").on(t.tableId),
  check("unpaid_closings_amount_check", sql`amount > 0`),
]);

export const reviews = pgTable("reviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  tableId: uuid("table_id")
    .notNull()
    .references(() => restaurantTables.id, { onDelete: "cascade" }),
  tableSessionId: uuid("table_session_id")
    .notNull()
    .references(() => tableSessions.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull().default(""),
  customerName: text("customer_name"),
  customerPhone: text("customer_phone"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("idx_reviews_one_per_session").on(t.tableSessionId),
  index("idx_reviews_restaurant_created").on(t.restaurantId, t.createdAt),
  index("idx_reviews_table").on(t.tableId),
  check("reviews_rating_check", sql`rating between 1 and 5`),
]);

export type Account = typeof accounts.$inferSelect;
export type Restaurant = typeof restaurants.$inferSelect;
export type StaffMember = typeof staffMembers.$inferSelect;
export type SubscriptionPayment = typeof subscriptionPayments.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type MenuCategory = typeof menuCategories.$inferSelect;
export type MenuItem = typeof menuItems.$inferSelect;
export type MenuItemVariant = typeof menuItemVariants.$inferSelect;
export type RestaurantTable = typeof restaurantTables.$inferSelect;
export type TableSession = typeof tableSessions.$inferSelect;
export type WaiterCall = typeof waiterCalls.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type Review = typeof reviews.$inferSelect;
