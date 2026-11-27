import { existsSync, readdirSync, readFileSync } from "fs";
import path from "path";
import postgres from "postgres";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
} else if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

async function migrate() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set.");
  }

  const sql = postgres(connectionString, { prepare: false, max: 1 });

  try {
    await sql`
      CREATE TABLE IF NOT EXISTS _tableos_migrations (
        filename TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    const appliedRows = await sql<{ filename: string }[]>`
      SELECT filename FROM _tableos_migrations
    `;
    const applied = new Set(appliedRows.map((row) => row.filename));

    const migrationsDir = path.join(process.cwd(), "src", "db", "migrations");
    const files = readdirSync(migrationsDir)
      .filter((name) => name.endsWith(".sql"))
      .sort();

    for (const file of files) {
      if (applied.has(file)) {
        continue;
      }

      const content = readFileSync(path.join(migrationsDir, file), "utf8");
      console.log(`Applying migration: ${file}`);
      await sql.begin(async (tx) => {
        await tx.unsafe(content);
        await tx.unsafe(
          "INSERT INTO _tableos_migrations (filename) VALUES ($1)",
          [file],
        );
      });
    }

    console.log("All migrations applied.");
  } finally {
    await sql.end();
  }
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
