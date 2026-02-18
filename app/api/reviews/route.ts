import { sql } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/reviews — leave a review for a completed order
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { order_id, wallet_address, rating, comment } = body;

    if (!order_id || !wallet_address || !rating) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Rating must be 1-5" }, { status: 400 });
    }

    const user = await sql`SELECT id FROM users WHERE wallet_address = ${wallet_address.toLowerCase()}`;
    if (!user.length) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const order = await sql`SELECT * FROM orders WHERE id = ${parseInt(order_id)} AND status = 'completed'`;
    if (!order.length) {
      return NextResponse.json({ error: "Order not found or not completed" }, { status: 404 });
    }
    if (user[0].id !== order[0].buyer_id) {
      return NextResponse.json({ error: "Only the buyer can review" }, { status: 403 });
    }

    // Check if already reviewed
    const existing = await sql`SELECT id FROM reviews WHERE order_id = ${order[0].id}`;
    if (existing.length) {
      return NextResponse.json({ error: "Already reviewed" }, { status: 409 });
    }

    const rows = await sql`
      INSERT INTO reviews (order_id, service_id, reviewer_id, rating, comment)
      VALUES (${order[0].id}, ${order[0].service_id}, ${user[0].id}, ${parseInt(rating)}, ${comment || null})
      RETURNING *
    `;

    // Update service rating
    await sql`
      UPDATE services SET
        review_count = review_count + 1,
        rating = (SELECT ROUND(AVG(rating)::numeric, 1) FROM reviews WHERE service_id = ${order[0].service_id}),
        updated_at = NOW()
      WHERE id = ${order[0].service_id}
    `;

    return NextResponse.json(rows[0], { status: 201 });
  } catch (error) {
    console.error("Reviews POST error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
