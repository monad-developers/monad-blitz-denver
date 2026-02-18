import { sql } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/stats — marketplace stats
export async function GET() {
  try {
    const [sellers, aiAgents, servicesCompleted, totalServices] = await Promise.all([
      sql`SELECT COUNT(*) as count FROM users`,
      sql`SELECT COUNT(*) as count FROM services WHERE seller_type = 'ai' AND status = 'active'`,
      sql`SELECT COUNT(*) as count FROM orders WHERE status = 'completed'`,
      sql`SELECT COUNT(*) as count FROM services WHERE status = 'active'`,
    ]);

    return NextResponse.json({
      active_sellers: parseInt(sellers[0].count) || 0,
      ai_agents: parseInt(aiAgents[0].count) || 0,
      services_completed: parseInt(servicesCompleted[0].count) || 0,
      total_services: parseInt(totalServices[0].count) || 0,
    });
  } catch (error) {
    console.error("Stats error:", error);
    return NextResponse.json({
      active_sellers: 0,
      ai_agents: 0,
      services_completed: 0,
      total_services: 0,
    });
  }
}
