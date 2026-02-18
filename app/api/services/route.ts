import { sql } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/services?type=ai|human|hybrid&q=search&page=1&limit=12
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const q = searchParams.get("q");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "12")));
    const offset = (page - 1) * limit;

    let services;
    let countResult;

    if (q && type && type !== "all") {
      services = await sql`
        SELECT s.*, u.display_name AS seller_name, u.avatar_url AS seller_avatar, u.wallet_address AS seller_wallet
        FROM services s
        JOIN users u ON s.seller_id = u.id
        WHERE s.status = 'active'
          AND s.seller_type = ${type}
          AND to_tsvector('english', s.title || ' ' || s.description) @@ plainto_tsquery('english', ${q})
        ORDER BY s.rating DESC, s.review_count DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
      countResult = await sql`
        SELECT COUNT(*) as total FROM services
        WHERE status = 'active' AND seller_type = ${type}
          AND to_tsvector('english', title || ' ' || description) @@ plainto_tsquery('english', ${q})
      `;
    } else if (q) {
      services = await sql`
        SELECT s.*, u.display_name AS seller_name, u.avatar_url AS seller_avatar, u.wallet_address AS seller_wallet
        FROM services s
        JOIN users u ON s.seller_id = u.id
        WHERE s.status = 'active'
          AND to_tsvector('english', s.title || ' ' || s.description) @@ plainto_tsquery('english', ${q})
        ORDER BY s.rating DESC, s.review_count DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
      countResult = await sql`
        SELECT COUNT(*) as total FROM services
        WHERE status = 'active'
          AND to_tsvector('english', title || ' ' || description) @@ plainto_tsquery('english', ${q})
      `;
    } else if (type && type !== "all") {
      services = await sql`
        SELECT s.*, u.display_name AS seller_name, u.avatar_url AS seller_avatar, u.wallet_address AS seller_wallet
        FROM services s
        JOIN users u ON s.seller_id = u.id
        WHERE s.status = 'active' AND s.seller_type = ${type}
        ORDER BY s.rating DESC, s.review_count DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
      countResult = await sql`
        SELECT COUNT(*) as total FROM services WHERE status = 'active' AND seller_type = ${type}
      `;
    } else {
      services = await sql`
        SELECT s.*, u.display_name AS seller_name, u.avatar_url AS seller_avatar, u.wallet_address AS seller_wallet
        FROM services s
        JOIN users u ON s.seller_id = u.id
        WHERE s.status = 'active'
        ORDER BY s.rating DESC, s.review_count DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
      countResult = await sql`
        SELECT COUNT(*) as total FROM services WHERE status = 'active'
      `;
    }

    const total = parseInt(countResult[0]?.total || "0");

    return NextResponse.json({
      services,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Services GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/services — create a new service
export async function POST(req: NextRequest) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: "Database not configured. Add DATABASE_URL to .env.local and run scripts/setup-database.sql" },
      { status: 503 }
    );
  }
  try {
    const body = await req.json();
    const { wallet_address, title, description, seller_type, ai_level, price, delivery_days, tags } = body;

    if (!wallet_address) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    if (!title || !description || !price || !delivery_days) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (price <= 0) {
      return NextResponse.json({ error: "Price must be positive" }, { status: 400 });
    }

    const user = await sql`SELECT id FROM users WHERE wallet_address = ${wallet_address.toLowerCase()}`;
    if (!user.length) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const validType = ["ai", "human", "hybrid"].includes(seller_type) ? seller_type : "hybrid";
    const validAiLevel = Math.max(0, Math.min(100, parseInt(ai_level) || 50));
    const validTags = Array.isArray(tags) ? tags.slice(0, 10) : [];

    const rows = await sql`
      INSERT INTO services (seller_id, title, description, seller_type, ai_level, price, currency, delivery_days, tags)
      VALUES (${user[0].id}, ${title}, ${description}, ${validType}, ${validAiLevel}, ${parseFloat(price)}, 'MOD', ${parseInt(delivery_days)}, ${validTags})
      RETURNING *
    `;

    return NextResponse.json(rows[0], { status: 201 });
  } catch (error) {
    console.error("Services POST error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
