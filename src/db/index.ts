import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  postgresClient?: ReturnType<typeof postgres>;
};

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is missing. Set it in .env.local before querying the database.",
    );
  }

  // Without this check the error itself would print the address, password included.
  if (!URL.canParse(connectionString)) {
    throw new Error(
      "DATABASE_URL is not a valid address. Enter it without quotes or spaces.",
    );
  }

  // prepare: false ensures compatibility with Supabase Transaction Pooler (port 6543).
  return postgres(connectionString, {
    prepare: false,
    max: 10,
  });
}

export function getDb() {
  if (!globalForDb.postgresClient) {
    globalForDb.postgresClient = createClient();
  }
  return drizzle(globalForDb.postgresClient, { schema });
}
