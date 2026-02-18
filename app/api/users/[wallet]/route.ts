import { sql } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/users/:wallet — get user profile + their services
export async function GET(_req: NextRequest, { params }: { params: Promise<{ wallet: string }> }) {
  try {
    const { wallet } = await params;
    const user = await sql`SELECT * FROM users WHERE wallet_address = ${wallet.toLowerCase()}`;
    if (!user.length) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const services = await sql`
      SELECT * FROM services WHERE seller_id = ${user[0].id} AND status = 'active' ORDER BY created_at DESC
    `;

    const stats = await sql`
      SELECT
        COUNT(*) FILTER (WHERE status = 'completed') as completed_orders,
        COALESCE(SUM(amount) FILTER (WHERE status = 'completed'), 0) as total_earned
      FROM orders WHERE seller_id = ${user[0].id}
    `;

    return NextResponse.json({
      user: user[0],
      services,
      stats: {
        completed_orders: parseInt(stats[0]?.completed_orders) || 0,
        total_earned: parseFloat(stats[0]?.total_earned) || 0,
        active_services: services.length,
      },
    });
  } catch (error) {
    console.error("User profile error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PATCH /api/users/:wallet — update profile
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ wallet: string }> }) {
  try {
    const { wallet } = await params;
    const body = await req.json();
    const { display_name, bio, avatar_url } = body;

    const rows = await sql`
      UPDATE users SET
        display_name = COALESCE(${display_name || null}, display_name),
        bio = COALESCE(${bio || null}, bio),
        avatar_url = COALESCE(${avatar_url || null}, avatar_url),
        updated_at = NOW()
      WHERE wallet_address = ${wallet.toLowerCase()}
      RETURNING *
    `;

    if (!rows.length) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error("User update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
