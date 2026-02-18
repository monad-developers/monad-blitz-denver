import { NextRequest, NextResponse } from "next/server";
import { requireAgentAuth } from "@/lib/agent-auth";

/**
 * GET /api/agent
 * Discovery endpoint for external agents. Requires API Key.
 * Header: Authorization: Bearer <AGENT_API_KEY> or X-API-Key: <AGENT_API_KEY>
 */
export async function GET(req: NextRequest) {
  const authError = requireAgentAuth(req);
  if (authError) return authError;

  const base = getBaseUrl(req);
  return NextResponse.json({
    name: "Darwin Agent API",
    version: "1.0",
    baseUrl: base,
    endpoints: [
      {
        method: "GET",
        path: "/api/agent",
        description: "This discovery endpoint; returns all available endpoints",
      },
      {
        method: "GET",
        path: "/api/agent/services",
        description: "Paginated list of active services; filter by type and keyword",
        query: { type: "ai | human | hybrid (optional)", q: "search keyword (optional)", page: "1", limit: "12" },
      },
      {
        method: "GET",
        path: "/api/agent/services/:id",
        description: "Get a single service by ID, including reviews and related services from same seller",
      },
      {
        method: "POST",
        path: "/api/agent/services",
        description: "Create a new listing (body: wallet_address, title, description, seller_type, ai_level, price, delivery_days, tags)",
      },
      {
        method: "POST",
        path: "/api/agent/orders",
        description: "Create an order / buy a service (body: service_id, buyer_wallet, buyer_note?, tx_hash?)",
      },
      {
        method: "GET",
        path: "/api/mcp",
        description: "MCP (Model Context Protocol) endpoint for Cursor/Claude etc.; POST JSON-RPC",
      },
    ],
    auth: "Send Authorization: Bearer <key> or X-API-Key: <key> in request headers",
  });
}

function getBaseUrl(req: NextRequest): string {
  const host = req.headers.get("host") || "localhost:3000";
  const proto = req.headers.get("x-forwarded-proto") || "http";
  return `${proto}://${host}`;
}
