#!/usr/bin/env node
/**
 * Run scripts/setup-database.sql against DATABASE_URL.
 * Loads .env.local automatically. Usage: node scripts/setup-db.mjs
 */
import { readFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { createRequire } from "module";

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

// Load .env.local
const envPath = join(process.cwd(), ".env.local");
if (existsSync(envPath)) {
  const content = readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#")) {
      const eq = trimmed.indexOf("=");
      if (eq > 0) {
        const key = trimmed.slice(0, eq).trim();
        let val = trimmed.slice(eq + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'")))
          val = val.slice(1, -1).replace(/\\n/g, "\n");
        process.env[key] = val;
      }
    }
  }
}

const url = process.env.DATABASE_URL;
if (!url || url.startsWith("postgresql://user:password")) {
  console.error("Missing or placeholder DATABASE_URL in .env.local");
  console.error("1. Create a project at https://neon.tech and copy the connection string");
  console.error("2. Add to .env.local: DATABASE_URL=postgresql://...");
  console.error("3. Run again: pnpm db:setup");
  process.exit(1);
}

async function main() {
  let pg;
  try {
    pg = await import("pg");
  } catch {
    console.error("Installing 'pg' for this script... run: pnpm add -D pg");
    process.exit(1);
  }
  const client = new pg.default.Client({ connectionString: url });
  try {
    await client.connect();
    const sql = readFileSync(join(__dirname, "setup-database.sql"), "utf8");
    await client.query(sql);
    console.log("Database setup done. Tables: users, services, orders, reviews, messages.");
  } catch (err) {
    console.error("Setup failed:", err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
