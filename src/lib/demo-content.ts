import type { StaffRole } from "@/lib/order-workflow";

/** What stands in the demo restaurant. All people and numbers are made up. */
export const DEMO_PROFILE = {
  name: "Spice Garden (Demo)",
  phone: "01700-000000",
  address: "House 24, Road 11, Banani, Dhaka",
  accentColor: "#2F5D46",
  wifiSsid: "SpiceGarden_Guest",
  wifiPassword: "welcome2026",
  vatPercent: 5,
};

export const DEMO_OWNER = "Tariqul Islam";

export const DEMO_STAFF: { name: string; role: Exclude<StaffRole, "OWNER"> }[] = [
  { name: "Nadia Rahman", role: "MANAGER" },
  { name: "Karim Mia", role: "WAITER" },
  { name: "Sumi Akter", role: "WAITER" },
  { name: "Rafiq Hasan", role: "KITCHEN" },
  { name: "Jamal Uddin", role: "KITCHEN" },
];

export const DEMO_TABLES = [
  { tableLabel: "Table 1", capacity: 2, posX: 12, posY: 24, shape: "ROUND" },
  { tableLabel: "Table 2", capacity: 4, posX: 40, posY: 24, shape: "SQUARE" },
  { tableLabel: "Table 3", capacity: 4, posX: 68, posY: 24, shape: "SQUARE" },
  { tableLabel: "Table 4", capacity: 6, posX: 12, posY: 58, shape: "RECTANGLE" },
  { tableLabel: "Table 5", capacity: 4, posX: 42, posY: 58, shape: "SQUARE" },
  { tableLabel: "VIP 1", capacity: 8, posX: 70, posY: 58, shape: "RECTANGLE", tableType: "VIP" },
];

type DemoDish = {
  name: string;
  description: string;
  price: number;
  mins: number;
  ingredients: string;
  allergens?: string;
  tags?: string;
  /** Sizes, with what each costs on top of the price. */
  sizes?: [string, number][];
  soldOut?: boolean;
};

export const DEMO_MENU: { category: string; dishes: DemoDish[] }[] = [
  {
    category: "Starters",
    dishes: [
      {
        name: "Chicken Shingara",
        description: "Crisp pastry filled with spiced minced chicken.",
        price: 120,
        mins: 10,
        ingredients: "Flour, chicken, cumin, coriander, green chili",
        allergens: "Gluten",
        tags: "Popular",
        sizes: [["4 pieces", 0], ["8 pieces", 110]],
      },
      {
        name: "Beef Seekh Kebab",
        description: "Charcoal-grilled skewers with mint chutney.",
        price: 340,
        mins: 16,
        ingredients: "Beef, garam masala, mint, garlic, ghee",
        allergens: "Dairy",
        tags: "Spicy",
      },
    ],
  },
  {
    category: "Biryani and rice",
    dishes: [
      {
        name: "Mutton Kacchi",
        description: "Slow-cooked rice with tender mutton and potato.",
        price: 420,
        mins: 22,
        ingredients: "Mutton, chinigura rice, saffron, ghee, potato, yogurt",
        allergens: "Dairy",
        tags: "Popular, Halal",
        sizes: [["Half plate", 0], ["Full plate", 240]],
      },
      {
        name: "Chicken Tehari",
        description: "Fragrant rice cooked in mustard oil with green chili.",
        price: 290,
        mins: 18,
        ingredients: "Chicken, chinigura rice, mustard oil, green chili",
        tags: "Spicy",
      },
      {
        name: "Plain Polao",
        description: "Light, buttery rice that goes with every curry.",
        price: 110,
        mins: 8,
        ingredients: "Chinigura rice, ghee, bay leaf",
        allergens: "Dairy",
        tags: "Veg",
      },
    ],
  },
  {
    category: "Curries and bread",
    dishes: [
      {
        name: "Butter Chicken",
        description: "Roasted chicken in a mild tomato and cashew gravy.",
        price: 390,
        mins: 18,
        ingredients: "Chicken, tomato, cashew, butter, cream",
        allergens: "Dairy, Nuts",
        tags: "Mild",
      },
      {
        name: "Beef Bhuna",
        description: "Beef cooked slowly until the spices cling to it.",
        price: 360,
        mins: 20,
        ingredients: "Beef, onion, ginger, garlic, bay leaf",
        tags: "Spicy",
      },
      {
        name: "Garlic Naan",
        description: "Clay-oven bread brushed with garlic butter.",
        price: 85,
        mins: 8,
        ingredients: "Flour, yogurt, yeast, garlic, butter",
        allergens: "Gluten, Dairy",
        tags: "Veg",
      },
    ],
  },
  {
    category: "Drinks and desserts",
    dishes: [
      {
        name: "Mint Borhani",
        description: "Cold spiced yogurt drink with mint.",
        price: 110,
        mins: 5,
        ingredients: "Yogurt, mint, black salt, mustard",
        allergens: "Dairy",
        sizes: [["Glass", 0], ["1 litre jug", 210]],
      },
      {
        name: "Fresh Lime Soda",
        description: "Lime, soda and a pinch of salt.",
        price: 90,
        mins: 4,
        ingredients: "Lime, soda water, sugar, salt",
        tags: "Veg",
      },
      {
        name: "Saffron Firni",
        description: "Rice pudding in a clay pot, topped with pistachio.",
        price: 140,
        mins: 5,
        ingredients: "Rice, milk, sugar, saffron, pistachio",
        allergens: "Dairy, Nuts",
        soldOut: true,
      },
    ],
  },
];

/**
 * Bills of the last week, so sales and reviews have something to show. The
 * tables themselves start empty, ready for a live order.
 */
export const DEMO_VISITS: {
  hoursAgo: number;
  table: number;
  dishes: [string, number][];
  method: "PHYSICAL_CASH" | "PHYSICAL_CARD" | "ONLINE_MFS";
  review?: [number, string, string?];
}[] = [
  { hoursAgo: 150, table: 1, dishes: [["Mutton Kacchi", 2], ["Mint Borhani", 2]], method: "PHYSICAL_CASH", review: [5, "The kacchi was perfect.", "Imran"] },
  { hoursAgo: 126, table: 3, dishes: [["Chicken Tehari", 3], ["Fresh Lime Soda", 3]], method: "ONLINE_MFS" },
  { hoursAgo: 123, table: 5, dishes: [["Butter Chicken", 2], ["Garlic Naan", 6], ["Beef Bhuna", 2]], method: "PHYSICAL_CARD", review: [4, "Great food. The naan took a little long.", "Farhana"] },
  { hoursAgo: 101, table: 0, dishes: [["Beef Seekh Kebab", 1], ["Garlic Naan", 2]], method: "PHYSICAL_CASH" },
  { hoursAgo: 78, table: 2, dishes: [["Mutton Kacchi", 3], ["Fresh Lime Soda", 2]], method: "ONLINE_MFS", review: [5, "খাবার দারুণ, অর্ডার করাও সহজ।", "রাশেদ"] },
  { hoursAgo: 74, table: 4, dishes: [["Chicken Shingara", 2], ["Mint Borhani", 3]], method: "PHYSICAL_CASH" },
  { hoursAgo: 53, table: 5, dishes: [["Mutton Kacchi", 5], ["Beef Bhuna", 2], ["Mint Borhani", 5]], method: "PHYSICAL_CARD" },
  { hoursAgo: 50, table: 1, dishes: [["Butter Chicken", 1], ["Plain Polao", 2]], method: "PHYSICAL_CASH", review: [3, "Tasty, but it was too crowded."] },
  { hoursAgo: 29, table: 3, dishes: [["Beef Bhuna", 2], ["Plain Polao", 3], ["Fresh Lime Soda", 3]], method: "ONLINE_MFS" },
  { hoursAgo: 26, table: 0, dishes: [["Chicken Tehari", 2], ["Mint Borhani", 1]], method: "PHYSICAL_CASH", review: [5, "Calling the waiter from the phone is so handy.", "Mitu"] },
  { hoursAgo: 0.4, table: 2, dishes: [["Mutton Kacchi", 2], ["Beef Seekh Kebab", 1], ["Garlic Naan", 2]], method: "PHYSICAL_CARD" },
  { hoursAgo: 0.2, table: 4, dishes: [["Chicken Tehari", 4], ["Fresh Lime Soda", 4]], method: "PHYSICAL_CASH", review: [4, "Quick service.", "Sabbir"] },
];
