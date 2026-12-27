import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { FloorLayoutData } from "@/lib/floor-layout";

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
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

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
});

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
});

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
});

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
});

export const restaurantTables = pgTable("restaurant_tables", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  tableLabel: text("table_label").notNull(),
  capacity: integer("capacity").notNull().default(4),
  qrToken: text("qr_token").notNull().unique(),
  posX: integer("pos_x").notNull().default(12),
  posY: integer("pos_y").notNull().default(15),
  tableType: text("table_type").notNull().default("REGULAR"),
  shape: text("shape").notNull().default("SQUARE"),
  isReserved: boolean("is_reserved").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const tableSessions = pgTable("table_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  tableId: uuid("table_id")
    .notNull()
    .references(() => restaurantTables.id, { onDelete: "cascade" }),
  sessionToken: text("session_token").notNull().unique(),
  status: text("status").notNull().default("OPEN_UNVERIFIED"),
  confirmedByStaffId: uuid("confirmed_by_staff_id").references(
    () => staffMembers.id,
    { onDelete: "set null" },
  ),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
});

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
});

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
});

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
});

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
});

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
});

export type Account = typeof accounts.$inferSelect;
export type Restaurant = typeof restaurants.$inferSelect;
export type StaffMember = typeof staffMembers.$inferSelect;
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
