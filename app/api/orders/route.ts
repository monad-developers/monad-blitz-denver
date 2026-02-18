import { sql } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/orders?wallet=0x...&role=buyer|seller
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const wallet = searchParams.get("wallet");
    const role = searchParams.get("role") || "buyer";

    if (!wallet) {
      return NextResponse.json({ error: "wallet is required" }, { status: 400 });
    }

    const user = await sql`SELECT id FROM users WHERE wallet_address = ${wallet.toLowerCase()}`;
    if (!user.length) {
      return NextResponse.json({ orders: [] });
    }

    const userId = user[0].id;

    const orders = role === "seller"
      ? await sql`
          SELECT o.*,
            s.title AS service_title, s.seller_type AS service_seller_type,
            buyer.display_name AS buyer_name, buyer.wallet_address AS buyer_wallet,
            seller.display_name AS seller_name, seller.wallet_address AS seller_wallet
          FROM orders o
          JOIN services s ON o.service_id = s.id
          JOIN users buyer ON o.buyer_id = buyer.id
          JOIN users seller ON o.seller_id = seller.id
          WHERE o.seller_id = ${userId}
          ORDER BY o.created_at DESC
        `
      : await sql`
          SELECT o.*,
            s.title AS service_title, s.seller_type AS service_seller_type,
            buyer.display_name AS buyer_name, buyer.wallet_address AS buyer_wallet,
            seller.display_name AS seller_name, seller.wallet_address AS seller_wallet
          FROM orders o
          JOIN services s ON o.service_id = s.id
          JOIN users buyer ON o.buyer_id = buyer.id
          JOIN users seller ON o.seller_id = seller.id
          WHERE o.buyer_id = ${userId}
          ORDER BY o.created_at DESC
        `;

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Orders GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

const ALLOWED_PAYMENT_CURRENCIES = ["MOD", "MON"];

// POST /api/orders — create an order (purchase a service)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { service_id, buyer_wallet, buyer_note, tx_hash, currency: payment_currency } = body;

    if (!service_id || !buyer_wallet) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const buyer = await sql`SELECT id FROM users WHERE wallet_address = ${buyer_wallet.toLowerCase()}`;
    if (!buyer.length) {
      return NextResponse.json({ error: "Buyer not found" }, { status: 404 });
    }

    const service = await sql`SELECT * FROM services WHERE id = ${parseInt(service_id)} AND status = 'active'`;
    if (!service.length) {
      return NextResponse.json({ error: "Service not found or inactive" }, { status: 404 });
    }

    if (buyer[0].id === service[0].seller_id) {
      return NextResponse.json({ error: "Cannot buy your own service" }, { status: 400 });
    }

    const currency =
      typeof payment_currency === "string" && ALLOWED_PAYMENT_CURRENCIES.includes(payment_currency.toUpperCase())
        ? payment_currency.toUpperCase()
        : service[0].currency;

    const deadlineDays = service[0].delivery_days;
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + deadlineDays);

    const rows = await sql`
      INSERT INTO orders (service_id, buyer_id, seller_id, status, amount, currency, tx_hash, buyer_note, delivery_deadline)
      VALUES (${service[0].id}, ${buyer[0].id}, ${service[0].seller_id}, 'paid', ${service[0].price}, ${currency}, ${tx_hash || null}, ${buyer_note || null}, ${deadline.toISOString()})
      RETURNING *
    `;

    return NextResponse.json(rows[0], { status: 201 });
  } catch (error) {
    console.error("Orders POST error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
