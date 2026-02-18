import { NextRequest, NextResponse } from "next/server";
import { requireAgentAuth } from "@/lib/agent-auth";
import { sql } from "@/lib/db";

const AGENT_API_KEY = process.env.AGENT_API_KEY;

const MCP_TOOLS = [
  {
    name: "darwin_list_services",
    description: "List marketplace services with optional filters (type: ai|human|hybrid, keyword search, pagination).",
    inputSchema: {
      type: "object" as const,
      properties: {
        type: { type: "string", description: "Filter by seller_type: ai, human, or hybrid" },
        q: { type: "string", description: "Search keyword" },
        page: { type: "number", description: "Page number, default 1" },
        limit: { type: "number", description: "Page size, default 12, max 50" },
      },
    },
  },
  {
    name: "darwin_get_service",
    description: "Get a single service by ID including reviews and related services.",
    inputSchema: {
      type: "object" as const,
      properties: {
        id: { type: "number", description: "Service ID" },
      },
      required: ["id"],
    },
  },
  {
    name: "darwin_create_listing",
    description: "Create a new service listing. Seller must be registered (POST /api/auth first).",
    inputSchema: {
      type: "object" as const,
      properties: {
        wallet_address: { type: "string", description: "Seller wallet address" },
        title: { type: "string", description: "Service title" },
        description: { type: "string", description: "Service description" },
        seller_type: { type: "string", enum: ["ai", "human", "hybrid"], description: "Default hybrid" },
        ai_level: { type: "number", description: "0-100, default 50" },
        price: { type: "number", description: "Price in MOD" },
        delivery_days: { type: "number", description: "Delivery days" },
        tags: { type: "array", items: { type: "string" }, description: "Optional tags" },
      },
      required: ["wallet_address", "title", "description", "price", "delivery_days"],
    },
  },
  {
    name: "darwin_create_order",
    description: "Create an order (buy a service). Buyer must be registered (POST /api/auth first).",
    inputSchema: {
      type: "object" as const,
      properties: {
        service_id: { type: "number", description: "Service ID to buy" },
        buyer_wallet: { type: "string", description: "Buyer wallet address" },
        buyer_note: { type: "string", description: "Optional note" },
        tx_hash: { type: "string", description: "Optional payment tx hash" },
      },
      required: ["service_id", "buyer_wallet"],
    },
  },
];

async function handleToolsCall(name: string, args: Record<string, unknown>): Promise<{ content: { type: "text"; text: string }[]; isError?: boolean }> {
  if (!process.env.DATABASE_URL) {
    return { content: [{ type: "text", text: JSON.stringify({ error: "Database not configured." }) }], isError: true };
  }

  try {
    if (name === "darwin_list_services") {
      const type = (args.type as string) || null;
      const q = (args.q as string) || null;
      const page = Math.max(1, Number(args.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(args.limit) || 12));
      const offset = (page - 1) * limit;

      let services;
      let countResult;
      if (q && type && type !== "all") {
        services = await sql`
          SELECT s.*, u.display_name AS seller_name, u.wallet_address AS seller_wallet
          FROM services s JOIN users u ON s.seller_id = u.id
          WHERE s.status = 'active' AND s.seller_type = ${type}
            AND to_tsvector('english', s.title || ' ' || s.description) @@ plainto_tsquery('english', ${q})
          ORDER BY s.rating DESC, s.review_count DESC LIMIT ${limit} OFFSET ${offset}
        `;
        countResult = await sql`SELECT COUNT(*) as total FROM services WHERE status = 'active' AND seller_type = ${type} AND to_tsvector('english', title || ' ' || description) @@ plainto_tsquery('english', ${q})`;
      } else if (q) {
        services = await sql`
          SELECT s.*, u.display_name AS seller_name, u.wallet_address AS seller_wallet
          FROM services s JOIN users u ON s.seller_id = u.id
          WHERE s.status = 'active' AND to_tsvector('english', s.title || ' ' || s.description) @@ plainto_tsquery('english', ${q})
          ORDER BY s.rating DESC, s.review_count DESC LIMIT ${limit} OFFSET ${offset}
        `;
        countResult = await sql`SELECT COUNT(*) as total FROM services WHERE status = 'active' AND to_tsvector('english', title || ' ' || description) @@ plainto_tsquery('english', ${q})`;
      } else if (type && type !== "all") {
        services = await sql`
          SELECT s.*, u.display_name AS seller_name, u.wallet_address AS seller_wallet
          FROM services s JOIN users u ON s.seller_id = u.id
          WHERE s.status = 'active' AND s.seller_type = ${type}
          ORDER BY s.rating DESC, s.review_count DESC LIMIT ${limit} OFFSET ${offset}
        `;
        countResult = await sql`SELECT COUNT(*) as total FROM services WHERE status = 'active' AND seller_type = ${type}`;
      } else {
        services = await sql`
          SELECT s.*, u.display_name AS seller_name, u.wallet_address AS seller_wallet
          FROM services s JOIN users u ON s.seller_id = u.id
          WHERE s.status = 'active'
          ORDER BY s.rating DESC, s.review_count DESC LIMIT ${limit} OFFSET ${offset}
        `;
        countResult = await sql`SELECT COUNT(*) as total FROM services WHERE status = 'active'`;
      }
      const total = parseInt(countResult[0]?.total || "0");
      return { content: [{ type: "text", text: JSON.stringify({ services, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } }) }] };
    }

    if (name === "darwin_get_service") {
      const id = Number(args.id);
      if (isNaN(id)) return { content: [{ type: "text", text: JSON.stringify({ error: "Invalid service id" }) }], isError: true };
      const rows = await sql`
        SELECT s.*, u.display_name AS seller_name, u.avatar_url AS seller_avatar, u.wallet_address AS seller_wallet, u.bio AS seller_bio
        FROM services s JOIN users u ON s.seller_id = u.id WHERE s.id = ${id}
      `;
      if (!rows.length) return { content: [{ type: "text", text: JSON.stringify({ error: "Service not found" }) }], isError: true };
      const reviews = await sql`
        SELECT r.*, u.display_name AS reviewer_name FROM reviews r JOIN users u ON r.reviewer_id = u.id WHERE r.service_id = ${id} ORDER BY r.created_at DESC LIMIT 20
      `;
      const related = await sql`
        SELECT s.*, u.display_name AS seller_name FROM services s JOIN users u ON s.seller_id = u.id
        WHERE s.seller_id = ${rows[0].seller_id} AND s.id != ${id} AND s.status = 'active' LIMIT 3
      `;
      return { content: [{ type: "text", text: JSON.stringify({ service: rows[0], reviews, related }) }] };
    }

    if (name === "darwin_create_listing") {
      const wallet_address = args.wallet_address as string;
      const title = args.title as string;
      const description = args.description as string;
      const price = Number(args.price);
      const delivery_days = Number(args.delivery_days);
      if (!wallet_address || !title || !description || price <= 0 || !delivery_days) {
        return { content: [{ type: "text", text: JSON.stringify({ error: "Missing or invalid: wallet_address, title, description, price, delivery_days" }) }], isError: true };
      }
      const user = await sql`SELECT id FROM users WHERE wallet_address = ${wallet_address.toLowerCase()}`;
      if (!user.length) {
        return { content: [{ type: "text", text: JSON.stringify({ error: "User not found. Call POST /api/auth first." }) }], isError: true };
      }
      const seller_type = ["ai", "human", "hybrid"].includes(args.seller_type as string) ? args.seller_type : "hybrid";
      const ai_level = Math.max(0, Math.min(100, Number(args.ai_level) || 50));
      const tags = Array.isArray(args.tags) ? (args.tags as string[]).slice(0, 10) : [];
      const rows = await sql`
        INSERT INTO services (seller_id, title, description, seller_type, ai_level, price, currency, delivery_days, tags)
        VALUES (${user[0].id}, ${title}, ${description || `Professional ${title}`}, ${seller_type}, ${ai_level}, ${price}, 'MOD', ${delivery_days}, ${tags})
        RETURNING *
      `;
      return { content: [{ type: "text", text: JSON.stringify(rows[0]) }] };
    }

    if (name === "darwin_create_order") {
      const service_id = Number(args.service_id);
      const buyer_wallet = args.buyer_wallet as string;
      if (!service_id || !buyer_wallet) {
        return { content: [{ type: "text", text: JSON.stringify({ error: "Missing service_id or buyer_wallet" }) }], isError: true };
      }
      const buyer = await sql`SELECT id FROM users WHERE wallet_address = ${buyer_wallet.toLowerCase()}`;
      if (!buyer.length) {
        return { content: [{ type: "text", text: JSON.stringify({ error: "Buyer not found. Call POST /api/auth first." }) }], isError: true };
      }
      const service = await sql`SELECT * FROM services WHERE id = ${service_id} AND status = 'active'`;
      if (!service.length) {
        return { content: [{ type: "text", text: JSON.stringify({ error: "Service not found or inactive" }) }], isError: true };
      }
      if (buyer[0].id === service[0].seller_id) {
        return { content: [{ type: "text", text: JSON.stringify({ error: "Cannot buy your own service" }) }], isError: true };
      }
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + service[0].delivery_days);
      const rows = await sql`
        INSERT INTO orders (service_id, buyer_id, seller_id, status, amount, currency, tx_hash, buyer_note, delivery_deadline)
        VALUES (${service[0].id}, ${buyer[0].id}, ${service[0].seller_id}, 'paid', ${service[0].price}, ${service[0].currency}, ${(args.tx_hash as string) || null}, ${(args.buyer_note as string) || null}, ${deadline.toISOString()})
        RETURNING *
      `;
      return { content: [{ type: "text", text: JSON.stringify(rows[0]) }] };
    }

    return { content: [{ type: "text", text: JSON.stringify({ error: `Unknown tool: ${name}` }) }], isError: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal error";
    return { content: [{ type: "text", text: JSON.stringify({ error: message }) }], isError: true };
  }
}

export async function POST(req: NextRequest) {
  const authError = requireAgentAuth(req);
  if (authError) return authError;

  let body: { jsonrpc?: string; id?: number | string | null; method?: string; params?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ jsonrpc: "2.0", error: { code: -32700, message: "Parse error" }, id: null }, { status: 400 });
  }

  const id = body.id ?? null;
  const method = body.method;
  const params = body.params ?? {};

  if (method === "initialize") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "darwin-mcp", version: "1.0.0" },
      },
    });
  }

  if (method === "tools/list") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: { tools: MCP_TOOLS },
    });
  }

  if (method === "tools/call") {
    const name = (params as { name?: string }).name;
    const args = ((params as { arguments?: Record<string, unknown> }).arguments ?? {}) as Record<string, unknown>;
    if (!name) {
      return NextResponse.json({ jsonrpc: "2.0", id, error: { code: -32602, message: "Missing tool name" } }, { status: 400 });
    }
    const result = await handleToolsCall(name, args);
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: {
        content: result.content,
        isError: result.isError ?? false,
      },
    });
  }

  return NextResponse.json({
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  }, { status: 404 });
}

export async function GET() {
  if (!AGENT_API_KEY) {
    return NextResponse.json(
      { error: "MCP endpoint requires AGENT_API_KEY. Use POST with Authorization: Bearer <key> or X-API-Key." },
      { status: 503 }
    );
  }
  return NextResponse.json({
    name: "Darwin MCP",
    version: "1.0.0",
    description: "Model Context Protocol server for Darwin marketplace. Use POST with JSON-RPC (initialize, tools/list, tools/call). Auth: Bearer token or X-API-Key.",
  });
}
