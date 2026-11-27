import { existsSync } from "fs";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "./index";
import { accounts } from "./schema";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
} else if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

async function seed() {
  const email = (process.env.SUPER_ADMIN_EMAIL || "admin@tableos.app")
    .trim()
    .toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD || "ChangeMe123!";
  const fullName = process.env.SUPER_ADMIN_NAME || "TableOS Super Admin";

  const db = getDb();
  const existing = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.email, email))
    .limit(1);

  const passwordHash = await bcrypt.hash(password, 10);

  if (existing.length > 0) {
    await db
      .update(accounts)
      .set({
        passwordHash,
        fullName,
        globalRole: "SUPER_ADMIN",
        isActive: true,
        updatedAt: new Date(),
      })
      .where(eq(accounts.id, existing[0].id));
    console.log(`Updated Super Admin account: ${email}`);
  } else {
    await db.insert(accounts).values({
      email,
      passwordHash,
      fullName,
      globalRole: "SUPER_ADMIN",
      isActive: true,
    });
    console.log(`Created Super Admin account: ${email}`);
  }

  process.exit(0);
}

seed().catch((err) => {
  console.error("Failed to seed database:", err);
  process.exit(1);
});
