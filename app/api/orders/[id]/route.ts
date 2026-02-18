import { sql } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/orders/:id
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const orderId = parseInt(id);
    if (isNaN(orderId)) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const rows = await sql`
      SELECT o.*,
        s.title AS service_title, s.seller_type AS service_seller_type, s.delivery_days,
        buyer.display_name AS buyer_name, buyer.wallet_address AS buyer_wallet,
        seller.display_name AS seller_name, seller.wallet_address AS seller_wallet
      FROM orders o
      JOIN services s ON o.service_id = s.id
      JOIN users buyer ON o.buyer_id = buyer.id
      JOIN users seller ON o.seller_id = seller.id
      WHERE o.id = ${orderId}
    `;

    if (!rows.length) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const messages = await sql`
      SELECT m.*, u.display_name AS sender_name
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.order_id = ${orderId}
      ORDER BY m.created_at ASC
    `;

    return NextResponse.json({ order: rows[0], messages });
  } catch (error) {
    console.error("Order detail error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PATCH /api/orders/:id — update order status
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const orderId = parseInt(id);
    const body = await req.json();
    const { status, wallet_address } = body;

    if (isNaN(orderId)) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const validTransitions: Record<string, string[]> = {
      paid: ["in_progress", "cancelled"],
      in_progress: ["delivered", "cancelled"],
      delivered: ["completed", "disputed"],
      disputed: ["refunded", "completed"],
    };

    const order = await sql`SELECT * FROM orders WHERE id = ${orderId}`;
    if (!order.length) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const currentStatus = order[0].status;
    if (!validTransitions[currentStatus]?.includes(status)) {
      return NextResponse.json({ error: `Cannot transition from ${currentStatus} to ${status}` }, { status: 400 });
    }

    // Verify the user is involved in this order
    const user = await sql`SELECT id FROM users WHERE wallet_address = ${wallet_address?.toLowerCase()}`;
    if (!user.length) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    const uid = user[0].id;
    if (uid !== order[0].buyer_id && uid !== order[0].seller_id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    const now = new Date().toISOString();
    let rows;

    if (status === "delivered") {
      rows = await sql`UPDATE orders SET status = ${status}, delivered_at = ${now}, updated_at = ${now} WHERE id = ${orderId} RETURNING *`;
    } else if (status === "completed") {
      rows = await sql`UPDATE orders SET status = ${status}, completed_at = ${now}, updated_at = ${now} WHERE id = ${orderId} RETURNING *`;
    } else {
      rows = await sql`UPDATE orders SET status = ${status}, updated_at = ${now} WHERE id = ${orderId} RETURNING *`;
    }

    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error("Order PATCH error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
