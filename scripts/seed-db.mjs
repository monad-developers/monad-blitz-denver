#!/usr/bin/env node
/**
 * Run scripts/seed-data.sql (optional sample data). Loads .env.local.
 * Usage: pnpm db:seed  (run after pnpm db:setup)
 */
import { readFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));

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

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL not set in .env.local");
  process.exit(1);
}

const pg = await import("pg");
const client = new pg.default.Client({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();
  const sql = readFileSync(join(__dirname, "seed-data.sql"), "utf8");
  await client.query(sql);
  console.log("Seed data loaded.");
} catch (err) {
  console.error("Seed failed:", err.message);
  process.exit(1);
} finally {
  await client.end();
}
