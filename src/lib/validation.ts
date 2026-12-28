import { z } from "zod";
import { fitsBcrypt, MIN_PASSWORD } from "./password-rules";
import { TAKEN_METHODS, UNPAID_REASONS } from "./unpaid";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PIN_REGEX = /^\d{4}$/;
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

/** An update without any field makes a query that the database refuses. */
const changesSomething = (fields: object) => Object.keys(fields).length > 0;
const NOTHING_TO_CHANGE = "Nothing to change.";

export function slugifyRestaurantName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

export const registerRestaurantSchema = z.object({
  restaurantName: z.string().trim().min(2, "Restaurant name is required").max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Slug must be at least 3 characters")
    .max(48, "Slug must be at most 48 characters")
    .regex(SLUG_REGEX, "Slug may only contain lowercase letters, numbers, and hyphens"),
  phone: z.string().trim().min(7, "Valid phone number is required").max(24),
  address: z.string().trim().min(4, "Restaurant address is required").max(200),
  ownerName: z.string().trim().min(2, "Owner name is required").max(80),
  email: z.string().trim().toLowerCase().email("Valid email is required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  plan: z.enum(["TRIAL", "BASIC", "PRO"]).default("TRIAL"),
});

export const planPaymentSchema = z.object({
  plan: z.enum(["BASIC", "PRO"]),
  method: z.enum(["BKASH", "NAGAD"]),
  trxId: z
    .string()
    .transform((value) => value.replace(/\s/g, "").toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9]{6,20}$/)),
  senderPhone: z
    .string()
    .transform((value) => value.replace(/[\s-]/g, "").replace(/^\+?88(?=01)/, ""))
    .pipe(z.string().regex(/^01\d{9}$/)),
});

export const reviewPaymentSchema = z.object({ found: z.boolean() });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

/** The email, the password or both. Neither changes without the current password. */
export const changeCredentialsSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    email: z.string().trim().toLowerCase().email().max(200).optional(),
    newPassword: z.string().min(MIN_PASSWORD).max(128).refine(fitsBcrypt).optional(),
  })
  .refine((data) => data.email || data.newPassword, NOTHING_TO_CHANGE);

export const staffPinLoginSchema = z.object({
  pin: z.string().trim().regex(PIN_REGEX, "PIN must be exactly 4 digits"),
});

export const linkDeviceSchema = z.object({
  code: z.string().trim().min(20).max(100),
});

export const createDeviceLinkSchema = z.object({
  staffId: z.string().uuid().nullable(),
});

export const createStaffSchema = z.object({
  name: z.string().trim().min(2, "Staff name is required").max(60),
  role: z.enum(["MANAGER", "WAITER", "KITCHEN"]),
  pin: z.string().trim().regex(PIN_REGEX, "PIN must be exactly 4 digits"),
});

export const updateStaffSchema = z.object({
  isActive: z.boolean().optional(),
  pin: z.string().trim().regex(PIN_REGEX, "PIN must be exactly 4 digits").optional(),
}).refine(changesSomething, NOTHING_TO_CHANGE);

export const superAdminRestaurantUpdateSchema = z.object({
  subscriptionStatus: z
    .enum(["PENDING_APPROVAL", "ACTIVE", "SUSPENDED", "REJECTED"])
    .optional(),
  subscriptionPlan: z.enum(["TRIAL", "BASIC", "PRO"]).optional(),
  maxTables: z.number().int().min(1).max(500).optional(),
  planEndsAt: z.string().datetime().nullable().optional(),
});

export const updateRestaurantProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Restaurant code must be at least 3 characters")
    .max(48, "Restaurant code must be at most 48 characters")
    .regex(
      SLUG_REGEX,
      "Restaurant code may only contain lowercase letters, numbers, and hyphens",
    )
    .optional(),
  phone: z.string().trim().min(7).max(24).optional(),
  address: z.string().trim().min(4).max(200).optional(),
  accentColor: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, "Accent color must be a valid hex code")
    .optional(),
  wifiSsid: z.string().trim().max(64).nullable().optional(),
  wifiPassword: z.string().trim().max(100).nullable().optional(),
  googleReviewUrl: z
    .string()
    .trim()
    .url("Must be a valid URL")
    .or(z.literal(""))
    .nullable()
    .optional(),
  vatPercent: z
    .number()
    .min(0)
    .max(100)
    .optional(),
  logoUrl: z
    .string()
    .trim()
    .max(1_200_000, "Logo image payload must be 800 KB or smaller")
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("https://") ||
        val.startsWith("http://") ||
        val.startsWith("/") ||
        /^data:image\/(png|jpeg|jpg|webp|svg\+xml);/i.test(val),
      "Logo must be a PNG, SVG, WebP, or JPG image",
    )
    .nullable()
    .optional(),
});

const IMAGE_URL_SCHEMA = z
  .string()
  .trim()
  .max(300_000, "Image payload is too large")
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("https://") ||
      val.startsWith("http://") ||
      val.startsWith("/") ||
      val.startsWith("data:image/"),
    "Image must be a valid URL or uploaded image",
  );

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(50),
  sortOrder: z.number().int().min(0).max(1000).optional(),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(2).max(50).optional(),
  sortOrder: z.number().int().min(0).max(1000).optional(),
  isActive: z.boolean().optional(),
}).refine(changesSomething, NOTHING_TO_CHANGE);

export const menuVariantInputSchema = z.object({
  name: z.string().trim().min(1, "Variant name is required").max(40),
  priceDelta: z.number().min(0, "Price delta cannot be negative").max(100_000),
  isAvailable: z.boolean().optional(),
});

export const createMenuItemSchema = z.object({
  categoryId: z.string().uuid("Valid category is required"),
  name: z.string().trim().min(2, "Dish name is required").max(80),
  description: z.string().trim().max(400).optional().default(""),
  ingredients: z.string().trim().max(400).optional().default(""),
  allergens: z.string().trim().max(150).optional().default(""),
  tags: z.string().trim().max(150).optional().default(""),
  price: z.number().min(1, "Price must be greater than 0").max(500_000),
  imageUrl: IMAGE_URL_SCHEMA.nullable().optional(),
  isAvailable: z.boolean().optional().default(true),
  defaultPrepMins: z.number().int().min(1).max(180).optional().default(15),
  sortOrder: z.number().int().min(0).max(1000).optional().default(0),
  variants: z.array(menuVariantInputSchema).max(10).optional().default([]),
});

export const updateMenuItemSchema = createMenuItemSchema.partial();

export const createTableSchema = z.object({
  tableLabel: z.string().trim().min(1, "Table label is required").max(30),
  capacity: z.number().int().min(1).max(50).optional().default(4),
  posX: z.number().int().min(2).max(94).optional(),
  posY: z.number().int().min(4).max(90).optional(),
  tableType: z.enum(["REGULAR", "VIP"]).optional().default("REGULAR"),
  shape: z.enum(["SQUARE", "ROUND", "RECTANGLE"]).optional().default("SQUARE"),
  isReserved: z.boolean().optional().default(false),
});

export const updateTableSchema = z.object({
  tableLabel: z.string().trim().min(1).max(30).optional(),
  capacity: z.number().int().min(1).max(50).optional(),
  posX: z.number().int().min(2).max(94).optional(),
  posY: z.number().int().min(4).max(90).optional(),
  tableType: z.enum(["REGULAR", "VIP"]).optional(),
  shape: z.enum(["SQUARE", "ROUND", "RECTANGLE"]).optional(),
  isReserved: z.boolean().optional(),
  isActive: z.boolean().optional(),
  regenerateQr: z.boolean().optional(),
});

export const guestWaiterCallSchema = z.object({
  slug: z.string().trim().min(2).max(60),
  qrToken: z.string().trim().min(6).max(80),
  sessionToken: z.string().trim().min(6).max(100),
  callType: z.enum(["GENERAL", "WATER", "BILL", "HELP"]).default("GENERAL"),
  note: z.string().trim().max(140).optional(),
});

export const guestOrderItemSchema = z.object({
  menuItemId: z.string().uuid(),
  variantId: z.string().uuid().nullable().optional(),
  quantity: z.number().int().min(1).max(30),
  specialInstructions: z.string().trim().max(200).optional().default(""),
});

export const placeGuestOrderSchema = z.object({
  /** Same id, same order: the phone may send it again after a lost answer. */
  requestId: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(60),
  qrToken: z.string().trim().min(6).max(80),
  sessionToken: z.string().trim().min(6).max(100),
  notes: z.string().trim().max(250).optional().default(""),
  items: z.array(guestOrderItemSchema).min(1, "Cart cannot be empty").max(40),
});

export const staffOrderActionSchema = z.object({
  status: z.enum([
    "CONFIRMED",
    "PREPARING",
    "READY",
    "SERVED",
    "CANCELLED",
  ]),
  estimatedPrepMins: z.number().int().min(1).max(180).optional(),
});

export const resolveWaiterCallSchema = z.object({
  status: z.enum(["ACKNOWLEDGED", "RESOLVED"]),
});

export const kitchenToggleItemSchema = z.object({
  isAvailable: z.boolean(),
});

export const guestPaymentRequestSchema = z.object({
  slug: z.string().trim().min(2).max(60),
  qrToken: z.string().trim().min(6).max(80),
  sessionToken: z.string().trim().min(6).max(100),
  method: z.enum([
    "PHYSICAL_CASH",
    "PHYSICAL_CARD",
    "ONLINE_MFS",
    "ONLINE_CARD",
  ]),
  gatewayRef: z.string().trim().max(80).optional().default(""),
  amountOverride: z.number().positive().max(500_000).optional(),
  payerLabel: z.string().trim().max(40).optional().default(""),
});

export const staffPaymentActionSchema = z.object({
  status: z.enum(["PAID", "CANCELLED"]),
  closeSession: z.boolean().optional().default(false),
  unpaidReason: z.enum(UNPAID_REASONS).optional(),
});

export const closeSessionSchema = z.object({
  unpaidReason: z.enum(UNPAID_REASONS).optional(),
});

/** Money a guest gave the waiter without asking for the bill on the phone. */
export const takePaymentSchema = z.object({
  method: z.enum(TAKEN_METHODS),
});

export const guestReviewSchema = z.object({
  slug: z.string().trim().min(2).max(60),
  qrToken: z.string().trim().min(6).max(80),
  sessionToken: z.string().trim().min(6).max(100),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(400).optional().default(""),
  customerName: z.string().trim().max(80).optional().default(""),
  customerPhone: z.string().trim().max(30).optional().default(""),
});
