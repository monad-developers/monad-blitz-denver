import { sql } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/auth — upsert user by wallet address, return user record
export async function POST(req: NextRequest) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: "Database not configured. Add DATABASE_URL to .env.local and run scripts/setup-database.sql" },
      { status: 503 }
    );
  }
  try {
    const body = await req.json();
    const { wallet_address, display_name, wallet_type, chain_name } = body;

    if (!wallet_address || typeof wallet_address !== "string") {
      return NextResponse.json({ error: "wallet_address is required" }, { status: 400 });
    }

    const addr = wallet_address.toLowerCase();

    const rows = await sql`
      INSERT INTO users (wallet_address, display_name, wallet_type, chain_name)
      VALUES (${addr}, ${display_name || null}, ${wallet_type || null}, ${chain_name || 'Ethereum'})
      ON CONFLICT (wallet_address)
      DO UPDATE SET
        wallet_type = COALESCE(EXCLUDED.wallet_type, users.wallet_type),
        chain_name = COALESCE(EXCLUDED.chain_name, users.chain_name),
        updated_at = NOW()
      RETURNING *
    `;

    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error("Auth error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
