import { sql } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { requireAgentAuth } from "@/lib/agent-auth";

const ALLOWED_PAYMENT_CURRENCIES = ["MOD", "MON"];

/**
 * POST /api/agent/orders
 * Create an order (buy a service) on behalf of a buyer. Requires API Key. body: service_id, buyer_wallet, buyer_note?, tx_hash?, currency?
 */
export async function POST(req: NextRequest) {
  const authError = requireAgentAuth(req);
  if (authError) return authError;

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: "Database not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const { service_id, buyer_wallet, buyer_note, tx_hash, currency: payment_currency } = body;

    if (!service_id || !buyer_wallet) {
      return NextResponse.json(
        { error: "Missing required fields: service_id, buyer_wallet" },
        { status: 400 }
      );
    }

    const buyer = await sql`SELECT id FROM users WHERE wallet_address = ${buyer_wallet.toLowerCase()}`;
    if (!buyer.length) {
      return NextResponse.json(
        { error: "Buyer not found. Buyer must call POST /api/auth first to register." },
        { status: 404 }
      );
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

    const deadline = new Date();
    deadline.setDate(deadline.getDate() + service[0].delivery_days);

    const rows = await sql`
      INSERT INTO orders (service_id, buyer_id, seller_id, status, amount, currency, tx_hash, buyer_note, delivery_deadline)
      VALUES (${service[0].id}, ${buyer[0].id}, ${service[0].seller_id}, 'paid', ${service[0].price}, ${currency}, ${tx_hash || null}, ${buyer_note || null}, ${deadline.toISOString()})
      RETURNING *
    `;

    return NextResponse.json(rows[0], { status: 201 });
  } catch (error) {
    console.error("Agent orders POST error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
