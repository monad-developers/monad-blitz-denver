import { NextRequest, NextResponse } from "next/server";

const AGENT_API_KEY = process.env.AGENT_API_KEY;

/**
 * Read Agent API Key from request headers:
 * - Authorization: Bearer <key>
 * - X-API-Key: <key>
 */
export function getAgentApiKey(req: NextRequest): string | null {
  const auth = req.headers.get("Authorization");
  if (auth?.startsWith("Bearer ")) {
    return auth.slice(7).trim() || null;
  }
  const xKey = req.headers.get("X-API-Key");
  return xKey?.trim() || null;
}

/**
 * Validate that the request has a valid Agent API Key.
 * Returns 503 if AGENT_API_KEY is not set; 401 if missing or invalid.
 */
export function requireAgentAuth(req: NextRequest): NextResponse | null {
  if (!AGENT_API_KEY) {
    return NextResponse.json(
      { error: "Agent API is not configured. Set AGENT_API_KEY in environment." },
      { status: 503 }
    );
  }
  const key = getAgentApiKey(req);
  if (!key || key !== AGENT_API_KEY) {
    return NextResponse.json(
      { error: "Invalid or missing API key. Use Authorization: Bearer <key> or X-API-Key: <key>." },
      { status: 401 }
    );
  }
  return null;
}
