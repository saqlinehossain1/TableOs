import { existsSync, readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { assertLocalDatabase, readSuperAdminSeed } from "@/db/seed-guard";

const env = {
  SUPER_ADMIN_EMAIL: " Boss@Example.com ",
  SUPER_ADMIN_PASSWORD: "a-long-private-phrase",
};

describe("super admin seed", () => {
  it("takes the values from the environment", () => {
    expect(readSuperAdminSeed(env)).toMatchObject({
      email: "boss@example.com",
      password: "a-long-private-phrase",
    });
  });
  it("stops without a password, or with a short or published one", () => {
    for (const password of [undefined, "", "short", "ChangeMe123!", "Spice1234!"]) {
      expect(() => readSuperAdminSeed({ ...env, SUPER_ADMIN_PASSWORD: password })).toThrow();
    }
    expect(() => readSuperAdminSeed({ ...env, SUPER_ADMIN_EMAIL: "" })).toThrow();
  });
  it("has no password in the example file", () => {
    const example = existsSync(".env.example") ? readFileSync(".env.example", "utf8") : "";
    expect(example).toMatch(/^SUPER_ADMIN_PASSWORD=""$/m);
  });
});

describe("demo seed", () => {
  it("only runs on a database on this computer", () => {
    assertLocalDatabase("postgres://postgres@127.0.0.1:5432/demo");
    assertLocalDatabase("postgres://postgres@localhost/demo");
    expect(() => assertLocalDatabase(undefined)).toThrow();
    expect(() =>
      assertLocalDatabase("postgres://u:p@aws-0-x.pooler.supabase.com:6543/postgres"),
    ).toThrow();
  });
});
