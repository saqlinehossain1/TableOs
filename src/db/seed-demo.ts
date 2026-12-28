import { existsSync } from "fs";
import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { getDb } from "./index";
import {
  accounts,
  menuCategories,
  menuItems,
  menuItemVariants,
  restaurants,
  restaurantTables,
  staffMembers,
} from "./schema";
import { assertLocalDatabase } from "./seed-guard";
import { encryptText } from "../lib/crypto";
import { generateTableQrToken } from "../lib/tokens";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
} else if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

async function seedDemoMenuAndTables(
  db: ReturnType<typeof getDb>,
  restaurantId: string,
) {
  const existingCats = await db
    .select({ id: menuCategories.id })
    .from(menuCategories)
    .where(eq(menuCategories.restaurantId, restaurantId))
    .limit(1);

  if (existingCats.length === 0) {
    const insertedCategories = await db
      .insert(menuCategories)
      .values([
        { restaurantId, name: "Starters & Snacks", sortOrder: 0, isActive: true },
        { restaurantId, name: "Biryani & Rice", sortOrder: 1, isActive: true },
        { restaurantId, name: "Grills & Curries", sortOrder: 2, isActive: true },
        { restaurantId, name: "Drinks & Desserts", sortOrder: 3, isActive: true },
      ])
      .returning();

    const catByName = new Map(insertedCategories.map((c) => [c.name, c.id]));

    const demoItems = [
      {
        category: "Starters & Snacks",
        name: "Crispy Chicken Shingara Platter",
        description: "Four golden flaky pastries stuffed with spiced minced chicken and herbs.",
        ingredients: "Flour pastry, minced chicken, cumin, coriander, ginger, green chili",
        allergens: "Gluten",
        tags: "Popular, Halal",
        price: "220.00",
        isAvailable: true,
        defaultPrepMins: 12,
        variants: [
          { name: "4 Pieces", priceDelta: "0.00" },
          { name: "8 Pieces", priceDelta: "190.00" },
        ],
      },
      {
        category: "Starters & Snacks",
        name: "Smoked Beef Seekh Kebab",
        description: "Charcoal-grilled skewers served with mint-coriander chutney and onion rings.",
        ingredients: "Beef mince, garam masala, fresh mint, garlic, ghee",
        allergens: "Dairy",
        tags: "Chef Special, Spicy",
        price: "340.00",
        isAvailable: true,
        defaultPrepMins: 16,
        variants: [],
      },
      {
        category: "Biryani & Rice",
        name: "Old Dhaka Mutton Kacchi",
        description: "Slow-cooked aromatic basmati & chinigura kacchi with tender mutton and aloo.",
        ingredients: "Mutton, chinigura rice, saffron, desi ghee, potato, yogurt, fried onion",
        allergens: "Dairy",
        tags: "Signature, Halal",
        price: "420.00",
        isAvailable: true,
        defaultPrepMins: 22,
        variants: [
          { name: "Half Plate", priceDelta: "0.00" },
          { name: "Full Plate", priceDelta: "240.00" },
        ],
      },
      {
        category: "Biryani & Rice",
        name: "Chicken Dum Tehari",
        description: "Fragrant mustard-oil tehari infused with green chilies and whole spices.",
        ingredients: "Boneless chicken, chinigura rice, mustard oil, green chili, cardamom",
        allergens: "",
        tags: "Spicy",
        price: "290.00",
        isAvailable: true,
        defaultPrepMins: 18,
        variants: [
          { name: "Regular", priceDelta: "0.00" },
          { name: "Large", priceDelta: "130.00" },
        ],
      },
      {
        category: "Grills & Curries",
        name: "Butter Chicken Masala",
        description: "Silky tomato-cashew gravy with tandoor-roasted chicken tikka cubes.",
        ingredients: "Chicken tikka, tomato puree, cashew paste, butter, cream, fenugreek",
        allergens: "Dairy, Nuts",
        tags: "Creamy, Mild",
        price: "390.00",
        isAvailable: true,
        defaultPrepMins: 18,
        variants: [],
      },
      {
        category: "Grills & Curries",
        name: "Garlic Butter Naan",
        description: "Clay-oven baked flatbread brushed with roasted garlic and melted butter.",
        ingredients: "Refined flour, yogurt, yeast, roasted garlic, butter, cilantro",
        allergens: "Gluten, Dairy",
        tags: "Veg",
        price: "85.00",
        isAvailable: true,
        defaultPrepMins: 8,
        variants: [],
      },
      {
        category: "Drinks & Desserts",
        name: "Mint Borhani",
        description: "Chilled spiced yogurt drink blended with fresh mint, black salt, and roasted cumin.",
        ingredients: "Sour yogurt, fresh mint, coriander, green chili, black salt, mustard powder",
        allergens: "Dairy",
        tags: "Refreshing",
        price: "110.00",
        isAvailable: true,
        defaultPrepMins: 5,
        variants: [
          { name: "Glass (300ml)", priceDelta: "0.00" },
          { name: "Pitcher (1L)", priceDelta: "210.00" },
        ],
      },
      {
        category: "Drinks & Desserts",
        name: "Saffron Shahi Firni",
        description: "Traditional clay-pot rice pudding topped with pistachios and rose petals.",
        ingredients: "Ground rice, full-cream milk, sugar, saffron, cardamom, pistachio",
        allergens: "Dairy, Nuts",
        tags: "Sweet",
        price: "140.00",
        isAvailable: false,
        defaultPrepMins: 5,
        variants: [],
      },
    ];

    for (let idx = 0; idx < demoItems.length; idx += 1) {
      const item = demoItems[idx];
      const categoryId = catByName.get(item.category);
      if (!categoryId) continue;

      const [insertedItem] = await db
        .insert(menuItems)
        .values({
          restaurantId,
          categoryId,
          name: item.name,
          description: item.description,
          ingredients: item.ingredients,
          allergens: item.allergens,
          tags: item.tags,
          price: item.price,
          isAvailable: item.isAvailable,
          defaultPrepMins: item.defaultPrepMins,
          sortOrder: idx,
        })
        .returning({ id: menuItems.id });

      if (item.variants.length > 0) {
        await db.insert(menuItemVariants).values(
          item.variants.map((v, vIdx) => ({
            restaurantId,
            menuItemId: insertedItem.id,
            name: v.name,
            priceDelta: v.priceDelta,
            isAvailable: true,
            sortOrder: vIdx,
          })),
        );
      }
    }
    console.log("Seeded 4 categories and 8 demo menu items for Spice Garden Dhaka.");
  }

  const existingTables = await db
    .select({
      id: restaurantTables.id,
      tableLabel: restaurantTables.tableLabel,
    })
    .from(restaurantTables)
    .where(eq(restaurantTables.restaurantId, restaurantId));

  const floorPresets = [
    { label: "Table 1", capacity: 2, posX: 12, posY: 16, tableType: "REGULAR", shape: "ROUND", isReserved: false },
    { label: "Table 2", capacity: 4, posX: 38, posY: 16, tableType: "REGULAR", shape: "SQUARE", isReserved: false },
    { label: "Table 3", capacity: 4, posX: 64, posY: 16, tableType: "REGULAR", shape: "SQUARE", isReserved: false },
    { label: "Table 4", capacity: 6, posX: 14, posY: 56, tableType: "REGULAR", shape: "RECTANGLE", isReserved: true },
    { label: "Table 5", capacity: 4, posX: 44, posY: 56, tableType: "REGULAR", shape: "SQUARE", isReserved: false },
    { label: "VIP-1", capacity: 8, posX: 74, posY: 54, tableType: "VIP", shape: "RECTANGLE", isReserved: false },
  ];

  if (existingTables.length === 0) {
    await db.insert(restaurantTables).values(
      floorPresets.map((p) => ({
        restaurantId,
        tableLabel: p.label,
        capacity: p.capacity,
        posX: p.posX,
        posY: p.posY,
        tableType: p.tableType,
        shape: p.shape,
        isReserved: p.isReserved,
        qrToken: generateTableQrToken(),
      })),
    );
    console.log("Seeded 6 demo tables with 2D layout & QR tokens for Spice Garden Dhaka.");
  } else {
    for (const preset of floorPresets) {
      await db
        .update(restaurantTables)
        .set({
          posX: preset.posX,
          posY: preset.posY,
          tableType: preset.tableType,
          shape: preset.shape,
          isReserved: preset.isReserved,
        })
        .where(
          and(
            eq(restaurantTables.restaurantId, restaurantId),
            eq(restaurantTables.tableLabel, preset.label),
          ),
        );
    }
    console.log("Updated 2D floor layout for Spice Garden Dhaka demo tables.");
  }
}

async function seedDemo() {
  assertLocalDatabase(process.env.DATABASE_URL);
  const db = getDb();

  const existingRestaurant = await db
    .select({ id: restaurants.id, slug: restaurants.slug })
    .from(restaurants)
    .where(eq(restaurants.slug, "spice-garden"))
    .limit(1);

  if (existingRestaurant.length > 0) {
    const restId = existingRestaurant[0].id;
    const backfillMap = [
      { name: "Karim Mia", pin: "1111" },
      { name: "Chef Rafiq", pin: "2222" },
      { name: "Nadia Rahman", pin: "3333" },
    ];
    for (const item of backfillMap) {
      await db
        .update(staffMembers)
        .set({ pinEncrypted: encryptText(item.pin) })
        .where(
          and(
            eq(staffMembers.restaurantId, restId),
            eq(staffMembers.name, item.name),
          ),
        );
    }
    await db
      .update(restaurants)
      .set({ wifiPasswordEnc: encryptText("spice2026") })
      .where(eq(restaurants.id, restId));

    await seedDemoMenuAndTables(db, restId);
    console.log("Demo restaurant 'spice-garden' updated cleanly.");
    process.exit(0);
  }

  const ownerEmail = "owner@spicegarden.bd";
  const ownerPasswordHash = await bcrypt.hash("Spice1234!", 10);
  const waiterPinHash = await bcrypt.hash("1111", 10);
  const kitchenPinHash = await bcrypt.hash("2222", 10);
  const managerPinHash = await bcrypt.hash("3333", 10);

  const createdRestaurantId = await db.transaction(async (tx) => {
    let [ownerAccount] = await tx
      .select({ id: accounts.id })
      .from(accounts)
      .where(eq(accounts.email, ownerEmail))
      .limit(1);

    if (!ownerAccount) {
      [ownerAccount] = await tx
        .insert(accounts)
        .values({
          email: ownerEmail,
          passwordHash: ownerPasswordHash,
          fullName: "Tariqul Islam",
          globalRole: "USER",
          isActive: true,
        })
        .returning({ id: accounts.id });
    }

    const [restaurant] = await tx
      .insert(restaurants)
      .values({
        name: "Spice Garden Dhaka",
        slug: "spice-garden",
        phone: "01711-223344",
        address: "House 24, Road 11, Banani, Dhaka",
        ownerAccountId: ownerAccount.id,
        accentColor: "#EA580C",
        wifiSsid: "SpiceGarden_5G",
        wifiPasswordEnc: encryptText("spice2026"),
        vatPercent: "5.00",
        subscriptionPlan: "TRIAL",
        subscriptionStatus: "PENDING_APPROVAL",
        maxTables: 12,
      })
      .returning({ id: restaurants.id });

    await tx.insert(staffMembers).values([
      {
        restaurantId: restaurant.id,
        accountId: ownerAccount.id,
        name: "Tariqul Islam",
        role: "OWNER",
        isActive: true,
      },
      {
        restaurantId: restaurant.id,
        name: "Karim Mia",
        role: "WAITER",
        pinHash: waiterPinHash,
        pinEncrypted: encryptText("1111"),
        isActive: true,
      },
      {
        restaurantId: restaurant.id,
        name: "Chef Rafiq",
        role: "KITCHEN",
        pinHash: kitchenPinHash,
        pinEncrypted: encryptText("2222"),
        isActive: true,
      },
      {
        restaurantId: restaurant.id,
        name: "Nadia Rahman",
        role: "MANAGER",
        pinHash: managerPinHash,
        pinEncrypted: encryptText("3333"),
        isActive: true,
      },
    ]);

    return restaurant.id;
  });

  await seedDemoMenuAndTables(db, createdRestaurantId);
  console.log("Created demo restaurant: Spice Garden Dhaka (slug: spice-garden)");
  process.exit(0);
}

seedDemo().catch((err) => {
  console.error("Failed to seed demo restaurant:", err);
  process.exit(1);
});
