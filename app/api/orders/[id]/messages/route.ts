import { sql } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/orders/:id/messages — send a message in an order
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const orderId = parseInt(id);
    const body = await req.json();
    const { wallet_address, content } = body;

    if (isNaN(orderId) || !wallet_address || !content?.trim()) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const user = await sql`SELECT id FROM users WHERE wallet_address = ${wallet_address.toLowerCase()}`;
    if (!user.length) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Verify user is part of this order
    const order = await sql`SELECT * FROM orders WHERE id = ${orderId}`;
    if (!order.length) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (user[0].id !== order[0].buyer_id && user[0].id !== order[0].seller_id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    const rows = await sql`
      INSERT INTO messages (order_id, sender_id, content)
      VALUES (${orderId}, ${user[0].id}, ${content.trim()})
      RETURNING *
    `;

    return NextResponse.json(rows[0], { status: 201 });
  } catch (error) {
    console.error("Messages POST error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
