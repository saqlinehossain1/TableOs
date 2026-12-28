import { beforeEach, describe, expect, it, vi } from "vitest";

const { rows, insert } = vi.hoisted(() => ({
  rows: [] as unknown[][],
  insert: vi.fn(),
}));

// Each select() takes the next prepared result, in the order the code asks.
vi.mock("@/db", () => ({
  getDb: () => ({
    select: () => ({
      from: () => ({ where: () => ({ limit: async () => rows.shift() ?? [] }) }),
    }),
    insert: () => ({ values: () => ({ returning: insert }) }),
  }),
}));

import { resolveOrCreateTableSession } from "@/lib/table-session";

const restaurant = { id: "r1", subscriptionStatus: "ACTIVE", planEndsAt: null };
const table = { id: "t1" };
const visitId = "3f0c1b52-7d4e-4c1a-9a55-0c2f7d1e8b90";
const open = { id: "new", status: "OPEN_UNVERIFIED" };

describe("resolveOrCreateTableSession", () => {
  beforeEach(() => {
    rows.length = 0;
    insert.mockReset().mockResolvedValue([open]);
  });

  it("keeps a refreshed page on its closed visit", async () => {
    rows.push([restaurant], [table], [{ id: visitId, status: "CLOSED" }]);
    const result = await resolveOrCreateTableSession("spice", "qr", visitId);
    expect(result).toMatchObject({
      status: "OK",
      session: { id: visitId, status: "CLOSED" },
    });
    expect(insert).not.toHaveBeenCalled();
  });

  it("starts a visit when the QR code is scanned at a free table", async () => {
    rows.push([restaurant], [table], []);
    const result = await resolveOrCreateTableSession("spice", "qr");
    expect(result).toMatchObject({ status: "OK", session: open, resumed: false });
    expect(insert).toHaveBeenCalledOnce();
  });

  it("joins the open visit when a second phone scans", async () => {
    rows.push([restaurant], [table], [{ id: "open", status: "ACTIVE" }]);
    const result = await resolveOrCreateTableSession("spice", "qr");
    expect(result).toMatchObject({ session: { id: "open" }, resumed: true });
    expect(insert).not.toHaveBeenCalled();
  });

  it("treats a broken visit id as a scan", async () => {
    rows.push([restaurant], [table], []);
    await resolveOrCreateTableSession("spice", "qr", "not-an-id");
    expect(insert).toHaveBeenCalledOnce();
  });
});
