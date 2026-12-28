// Sets a new password for one existing account. Run it yourself:
//   node scripts/reset-password.mjs you@example.com
// The password is typed at a hidden prompt, so it never lands in shell history.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import postgres from "postgres";

const envFile = [".env.local", ".env"]
  .map((name) => fileURLToPath(new URL(`../${name}`, import.meta.url)))
  .find((path) => existsSync(path));
if (envFile) process.loadEnvFile(envFile);

function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    let value = "";
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.resume();
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === "\u0003") {
          stdin.setRawMode(false);
          stdout.write("\nCancelled. Nothing was changed.\n");
          process.exit(1);
        } else if (char === "\r" || char === "\n") {
          stdin.off("data", onData);
          stdin.setRawMode(false);
          stdin.pause();
          stdout.write("\n");
          resolve(value);
          return;
        } else if (char === "\u007f" || char === "\b") {
          if (value) stdout.write("\b \b");
          value = value.slice(0, -1);
        } else if (char >= " ") {
          value += char;
          stdout.write(hidden ? "*" : char);
        }
      }
    };
    stdin.on("data", onData);
  });
}

function problemWith(password) {
  if (password.length < 8) return "Use at least 8 characters.";
  if (Buffer.byteLength(password) > 72) return "Use at most 72 bytes.";
  return null;
}

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Usage: node scripts/reset-password.mjs <email>");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing.");
  if (!process.stdin.isTTY) throw new Error("Run this in a terminal.");

  const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 });
  try {
    const [account] = await sql`
      select id, full_name, global_role, is_active
      from accounts where email = ${email} limit 1`;
    if (!account) throw new Error(`No account uses ${email}.`);

    console.log(`Database: ${new URL(process.env.DATABASE_URL).hostname}`);
    console.log(`Account:  ${account.full_name} (${account.global_role})`);
    if (!account.is_active) {
      console.log("This account is inactive, so login stays blocked.");
    }

    const password = await ask("New password: ", true);
    const problem = problemWith(password);
    if (problem) throw new Error(problem);
    if ((await ask("Type it again: ", true)) !== password) {
      throw new Error("The two passwords are different.");
    }
    if ((await ask("Save this password? (y/n) ")).toLowerCase() !== "y") {
      throw new Error("Stopped.");
    }

    const hash = await bcrypt.hash(password, 10);
    const updated = await sql`
      update accounts set password_hash = ${hash}, updated_at = now()
      where id = ${account.id} returning id`;
    if (updated.length !== 1) throw new Error("The account was not updated.");
    console.log(`Password changed for ${email}. You can log in now.`);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((error) => {
  console.error(`${error.message || error.code || error}\nNothing was changed.`);
  process.exitCode = 1;
});
