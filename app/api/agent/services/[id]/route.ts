import { sql } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { requireAgentAuth } from "@/lib/agent-auth";

/**
 * GET /api/agent/services/:id
 * Get a single service by ID for external agents. Requires API Key.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = requireAgentAuth(req);
  if (authError) return authError;

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: "Database not configured." },
      { status: 503 }
    );
  }

  try {
    const { id } = await params;
    const serviceId = parseInt(id);
    if (isNaN(serviceId)) {
      return NextResponse.json({ error: "Invalid service ID" }, { status: 400 });
    }

    const rows = await sql`
      SELECT s.*, u.display_name AS seller_name, u.avatar_url AS seller_avatar, u.wallet_address AS seller_wallet, u.bio AS seller_bio
      FROM services s
      JOIN users u ON s.seller_id = u.id
      WHERE s.id = ${serviceId}
    `;

    if (!rows.length) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    const reviews = await sql`
      SELECT r.*, u.display_name AS reviewer_name, u.avatar_url AS reviewer_avatar
      FROM reviews r
      JOIN users u ON r.reviewer_id = u.id
      WHERE r.service_id = ${serviceId}
      ORDER BY r.created_at DESC
      LIMIT 20
    `;

    const related = await sql`
      SELECT s.*, u.display_name AS seller_name
      FROM services s
      JOIN users u ON s.seller_id = u.id
      WHERE s.seller_id = ${rows[0].seller_id}
        AND s.id != ${serviceId}
        AND s.status = 'active'
      LIMIT 3
    `;

    return NextResponse.json({ service: rows[0], reviews, related });
  } catch (error) {
    console.error("Agent service detail error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
