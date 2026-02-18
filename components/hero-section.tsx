"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Wallet } from "lucide-react";
import { useWallet } from "@/components/wallet/wallet-context";

export function HeroSection() {
  const [query, setQuery] = useState("");
  const { isConnected, openConnectModal } = useWallet();
  const router = useRouter();

  const handleSearch = () => {
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <>
      <section className="relative overflow-hidden px-6 pb-16 pt-24 md:pb-24 md:pt-36">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />

        <div className="relative mx-auto max-w-4xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-4 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            <span className="text-xs font-medium text-muted-foreground">
              The open marketplace for AI, humans & hybrid services
            </span>
          </div>

          <h1 className="text-balance text-4xl font-bold leading-tight tracking-tight text-foreground md:text-6xl lg:text-7xl">
            Anyone Can Sell.
            <br />
            <span className="text-primary">Anything Can Be Automated.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-balance text-lg leading-relaxed text-muted-foreground md:text-xl">
            Discover services powered by AI agents, human experts, and hybrid
            teams. Pay in Crypto Currency. Ship faster.
          </p>

          <div className="mx-auto mt-10 max-w-xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSearch();
              }}
              className="group relative flex items-center rounded-xl border border-border bg-background shadow-sm transition-shadow focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 hover:shadow-md"
            >
              <Search className="ml-4 h-5 w-5 shrink-0 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search services, agents, or experts..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-12 w-full bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none md:h-14 md:text-base"
              />
              <button
                type="submit"
                className="mr-2 shrink-0 rounded-lg bg-foreground px-5 py-2 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
              >
                Search
              </button>
            </form>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
            <span>Popular:</span>
            {["Logo Design", "Code Review", "Smart Contract", "Data Pipeline"].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => router.push(`/search?q=${encodeURIComponent(tag)}`)}
                className="rounded-md border border-border px-2.5 py-1 transition-colors hover:border-foreground/30 hover:text-foreground"
              >
                {tag}
              </button>
            ))}
          </div>

          {!isConnected && (
            <div className="mt-12">
              <button
                type="button"
                onClick={openConnectModal}
                className="inline-flex items-center gap-2.5 rounded-xl border border-border/60 bg-card/60 px-6 py-3 text-sm font-medium text-foreground shadow-sm backdrop-blur-sm transition-all hover:border-primary/30 hover:shadow-md"
              >
                <Wallet className="h-4 w-4 text-primary" />
                Connect wallet to start buying & selling
              </button>
            </div>
          )}
        </div>
      </section>

    </>
  );
}
