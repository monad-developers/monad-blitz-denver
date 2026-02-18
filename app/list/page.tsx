"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Rocket, Sparkles, Loader2, Wallet } from "lucide-react";
import { ChatPanel } from "@/components/listing/chat-panel";
import { PreviewCard, type ListingPreview } from "@/components/listing/preview-card";
import { useWallet } from "@/components/wallet/wallet-context";

const initialPreview: ListingPreview = {
  serviceName: "",
  description: "",
  price: 0,
  deliveryDays: 0,
  tags: [],
  aiLevel: 50,
};

export default function ListPage() {
  const [preview, setPreview] = useState<ListingPreview>(initialPreview);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [publishedId, setPublishedId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const { isConnected, address, openConnectModal } = useWallet();
  const router = useRouter();

  const handlePreviewUpdate = useCallback(
    (patch: Partial<ListingPreview>) => {
      setPreview((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const handleAILevelChange = useCallback((value: number) => {
    setPreview((prev) => ({ ...prev, aiLevel: value }));
  }, []);

  const canPublish =
    preview.serviceName.length > 0 && preview.price > 0 && preview.deliveryDays > 0;

  const getSellerType = (aiLevel: number) => {
    if (aiLevel >= 80) return "ai";
    if (aiLevel <= 20) return "human";
    return "hybrid";
  };

  const handlePublish = async () => {
    if (!isConnected || !address) {
      openConnectModal();
      return;
    }
    if (!canPublish) return;

    setPublishing(true);
    setError("");

    try {
      // First ensure user exists in DB
      await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wallet_address: address }),
      });

      // Create the service
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet_address: address,
          title: preview.serviceName,
          description: preview.description || `Professional ${preview.serviceName} service`,
          seller_type: getSellerType(preview.aiLevel),
          ai_level: preview.aiLevel,
          price: preview.price,
          delivery_days: preview.deliveryDays,
          tags: preview.tags,
        }),
      });

      const text = await res.text();
      if (!res.ok) {
        let errMsg = "Failed to publish";
        try {
          const data = JSON.parse(text);
          if (typeof data?.error === "string") errMsg = data.error;
        } catch {
          if (text.length > 0 && text.length < 200 && !text.startsWith("<")) errMsg = text;
        }
        throw new Error(errMsg);
      }

      let service: { id: string };
      try {
        service = JSON.parse(text);
      } catch {
        throw new Error("Invalid response from server");
      }
      setPublishedId(service.id);
      setPublished(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      {/* Background texture */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.02]"
        style={{
          backgroundImage: "radial-gradient(hsl(var(--foreground)) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="pointer-events-none fixed left-1/4 top-1/4 h-96 w-96 rounded-full bg-primary/5 blur-[120px]" />
      <div className="pointer-events-none fixed bottom-1/4 right-1/4 h-80 w-80 rounded-full bg-amber-400/5 blur-[100px]" />

      {/* Top bar */}
      <header className="relative z-10 border-b border-border/40 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back</span>
            </Link>
            <div className="h-4 w-px bg-border" />
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">Quick Listing</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!isConnected && (
              <button
                type="button"
                onClick={openConnectModal}
                className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <Wallet className="h-3.5 w-3.5" />
                Connect Wallet
              </button>
            )}
            <button
              type="button"
              disabled={!canPublish || publishing || published}
              onClick={handlePublish}
              className={
                canPublish && !published
                  ? "flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-all hover:bg-foreground/90 active:scale-[0.97] disabled:opacity-60"
                  : "flex items-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-muted-foreground"
              }
            >
              {publishing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Rocket className="h-4 w-4" />
              )}
              {published ? "Published" : publishing ? "Publishing..." : "Publish"}
            </button>
          </div>
        </div>
      </header>

      {error && (
        <div className="relative z-10 border-b border-red-200 bg-red-500/10 px-6 py-2 text-center text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Main area: Darwin chat on the left, Live Preview on the right synced with conversation */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col lg:min-h-0 lg:flex-row">
        <div className="flex min-h-[320px] flex-1 flex-col border-border/40 lg:min-h-0 lg:border-r">
          <ChatPanel onPreviewUpdate={handlePreviewUpdate} />
        </div>
        <div className="flex w-full flex-col border-t border-border/40 p-6 lg:w-[440px] lg:min-h-0 lg:border-l-0 lg:border-t-0">
          <PreviewCard preview={preview} onAILevelChange={handleAILevelChange} />
        </div>
      </div>

      {/* Published overlay */}
      {published && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-md">
          <div className="mx-4 flex max-w-sm flex-col items-center gap-4 rounded-2xl border border-border/60 bg-background/90 p-10 text-center shadow-2xl backdrop-blur-2xl">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Rocket className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Service Published!
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Your service <strong className="text-foreground">{preview.serviceName || "Untitled"}</strong> is now live on Darwin.
            </p>
            <div className="flex gap-3">
              {publishedId && (
                <button
                  type="button"
                  onClick={() => router.push(`/service/${publishedId}`)}
                  className="rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary/80"
                >
                  View Listing
                </button>
              )}
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
              >
                Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
