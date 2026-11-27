import { describe, expect, it } from "vitest";
import { generateTableQrToken } from "../tokens";
import {
  createCategorySchema,
  createMenuItemSchema,
  createTableSchema,
  updateTableSchema,
} from "../validation";

describe("QR token generation", () => {
  it("generates unique unguessable tokens prefixed with tb_", () => {
    const t1 = generateTableQrToken();
    const t2 = generateTableQrToken();
    expect(t1).toMatch(/^tb_[A-Za-z0-9_-]{16,}$/);
    expect(t2).toMatch(/^tb_[A-Za-z0-9_-]{16,}$/);
    expect(t1).not.toBe(t2);
  });
});

describe("Step 2 menu and table validation", () => {
  it("validates category and table schemas", () => {
    expect(createCategorySchema.safeParse({ name: "Biryani" }).success).toBe(
      true,
    );
    expect(createCategorySchema.safeParse({ name: "A" }).success).toBe(false);

    expect(
      createTableSchema.safeParse({
        tableLabel: "VIP-1",
        capacity: 6,
        posX: 40,
        posY: 50,
        tableType: "VIP",
        shape: "RECTANGLE",
        isReserved: true,
      }).success,
    ).toBe(true);
    expect(
      updateTableSchema.safeParse({
        regenerateQr: true,
        posX: 24,
        posY: 60,
        isReserved: false,
      }).success,
    ).toBe(true);
    expect(
      updateTableSchema.safeParse({ posX: 150 }).success,
    ).toBe(false);
  });

  it("validates menu items with variants and blocks unsafe image schemes", () => {
    const valid = createMenuItemSchema.safeParse({
      categoryId: "11111111-1111-4111-8111-111111111111",
      name: "Mutton Kacchi",
      price: 420,
      ingredients: "Mutton, chinigura rice, ghee",
      variants: [
        { name: "Half", priceDelta: 0 },
        { name: "Full", priceDelta: 240 },
      ],
    });
    expect(valid.success).toBe(true);

    const xssImage = createMenuItemSchema.safeParse({
      categoryId: "11111111-1111-4111-8111-111111111111",
      name: "Test Dish",
      price: 100,
      imageUrl: "javascript:alert(1)",
    });
    expect(xssImage.success).toBe(false);
  });
});
