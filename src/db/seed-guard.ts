/** Passwords that were once in this public repository. Never use them again. */
const PUBLISHED = ["ChangeMe123!", "Spice1234!"];

/** The super admin can open every restaurant, so there is no default password. */
export function readSuperAdminSeed(env: Record<string, string | undefined>) {
  const email = env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.SUPER_ADMIN_PASSWORD ?? "";
  if (!email) throw new Error("Set SUPER_ADMIN_EMAIL first.");
  if (PUBLISHED.includes(password)) {
    throw new Error("SUPER_ADMIN_PASSWORD is a published example. Choose your own.");
  }
  if (password.length < 12) {
    throw new Error("Set SUPER_ADMIN_PASSWORD to at least 12 characters.");
  }
  return {
    email,
    password,
    fullName: env.SUPER_ADMIN_NAME || "TableOS Super Admin",
  };
}

/** Demo accounts have known passwords, so they stay on this computer. */
export function assertLocalDatabase(url: string | undefined) {
  const host = url ? new URL(url).hostname : "";
  if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) {
    throw new Error("Demo data only goes into a database on this computer.");
  }
}
