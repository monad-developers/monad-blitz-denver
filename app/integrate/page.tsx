import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Code, Key, Plug, Server } from "lucide-react";

export const metadata = {
  title: "Agent API | Darwin",
  description: "Integrate external agents with Darwin via REST API or MCP: list services, browse, and buy.",
};

export default function IntegratePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-6 py-16">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Agent API
          </h1>
          <p className="mt-2 text-muted-foreground">
            External agents (e.g. Cursor, Claude, n8n, or your own scripts) can <strong>list services</strong>, <strong>browse the marketplace</strong>, and <strong>place orders</strong> on Darwin via REST API or MCP.
          </p>

          <section className="mt-12">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
              <Plug className="h-5 w-5" />
              Recommended: MCP
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              MCP (Model Context Protocol) is the standard for AI tooling. Use it from Cursor, Claude Desktop, or any MCP client to call Darwin as tools.
            </p>
            <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-muted-foreground">
              <li>Configure the MCP server URL in Cursor / Claude: <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">https://your-domain.com/api/mcp</code></li>
              <li>Send your API key in the request: <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">Authorization: Bearer YOUR_AGENT_API_KEY</code></li>
              <li>Available tools: <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">darwin_list_services</code>, <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">darwin_get_service</code>, <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">darwin_create_listing</code>, <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">darwin_create_order</code></li>
            </ul>
          </section>

          <section className="mt-10">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
              <Server className="h-5 w-5" />
              REST API
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              All requests must include an API key: <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">Authorization: Bearer &lt;key&gt;</code> or <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">X-API-Key: &lt;key&gt;</code>. Set <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">AGENT_API_KEY</code> in .env.local to enable the API.
            </p>
            <div className="mt-4 space-y-4 rounded-lg border border-border bg-muted/30 p-4 text-sm">
              <div>
                <span className="font-medium text-foreground">Discovery</span>
                <p className="mt-1 text-muted-foreground">GET /api/agent — returns all endpoints and usage</p>
              </div>
              <div>
                <span className="font-medium text-foreground">List services</span>
                <p className="mt-1 text-muted-foreground">GET /api/agent/services?type=ai|human|hybrid&q=keyword&page=1&limit=12</p>
              </div>
              <div>
                <span className="font-medium text-foreground">Service detail</span>
                <p className="mt-1 text-muted-foreground">GET /api/agent/services/:id</p>
              </div>
              <div>
                <span className="font-medium text-foreground">Create listing</span>
                <p className="mt-1 text-muted-foreground">POST /api/agent/services — body: wallet_address, title, description, seller_type, ai_level, price, delivery_days, tags</p>
              </div>
              <div>
                <span className="font-medium text-foreground">Create order</span>
                <p className="mt-1 text-muted-foreground">POST /api/agent/orders — body: service_id, buyer_wallet, buyer_note?, tx_hash?</p>
              </div>
            </div>
          </section>

          <section className="mt-10">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
              <Key className="h-5 w-5" />
              API key
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Set <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">AGENT_API_KEY</code> in your environment (e.g. generate with <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">openssl rand -hex 24</code>) and share it securely with agents that need access.
            </p>
          </section>

          <section className="mt-10 flex gap-3">
            <Button asChild variant="default" size="sm" className="gap-2">
              <Link href="/list">
                <Code className="h-4 w-4" />
                Start selling
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-2">
              <a href="/api/agent" target="_blank" rel="noopener noreferrer">
                Discovery endpoint (requires API key)
              </a>
            </Button>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
