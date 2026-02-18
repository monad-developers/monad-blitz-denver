"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Send, Bot, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ListingPreview } from "./preview-card";

interface ChatPanelProps {
  onPreviewUpdate: (patch: Partial<ListingPreview>) => void;
}

function extractListingData(text: string): Partial<ListingPreview> | null {
  const match = text.match(/<listing_data>([\s\S]*?)<\/listing_data>/);
  if (!match) return null;
  try {
    let raw = match[1].trim();
    // Handle AI response wrapped in ```json ... ```
    const codeBlock = raw.match(/^```(?:json)?\s*([\s\S]*?)```$/);
    if (codeBlock) raw = codeBlock[1].trim();
    const data = JSON.parse(raw) as Record<string, unknown>;
    const patch: Partial<ListingPreview> = {};
    if (typeof data.serviceName === "string" && data.serviceName)
      patch.serviceName = data.serviceName;
    if (typeof data.description === "string" && data.description)
      patch.description = data.description;
    if (Array.isArray(data.tags) && data.tags.length > 0)
      patch.tags = data.tags.filter((t): t is string => typeof t === "string");
    const price = typeof data.price === "number" ? data.price : Number(data.price);
    if (Number.isFinite(price) && price > 0) patch.price = price;
    const deliveryDays =
      typeof data.deliveryDays === "number" ? data.deliveryDays : Number(data.deliveryDays);
    if (Number.isFinite(deliveryDays) && deliveryDays > 0) patch.deliveryDays = deliveryDays;
    return Object.keys(patch).length > 0 ? patch : null;
  } catch {
    return null;
  }
}

function getMessageText(parts: Array<{ type: string; text?: string }>): string {
  return parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");
}

function cleanDisplayText(text: string): string {
  return text.replace(/<listing_data>[\s\S]*?<\/listing_data>/g, "").trim();
}

export function ChatPanel({ onPreviewUpdate }: ChatPanelProps) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const processedRef = useRef(new Set<string>());

  const { messages, sendMessage, status, error, clearError } = useChat({
    transport: new DefaultChatTransport({ api: "/api/listing-chat" }),
    initialMessages: [
      {
        id: "init",
        role: "assistant",
        parts: [
          {
            type: "text",
            text: "Hey! I'm Darwin, your listing assistant. What service do you want to sell on the marketplace?",
          },
        ],
      },
    ],
  });

  const isLoading = status === "streaming" || status === "submitted";

  // Extract listing data from AI reply and sync to Live Preview. When streaming, only mark as processed after full <listing_data> parse to avoid missing updates.
  const extractFromMessages = useCallback(() => {
    for (const msg of messages) {
      if (msg.role !== "assistant") continue;
      const text = getMessageText(msg.parts);
      if (!text) continue;

      const patch = extractListingData(text);
      if (patch) {
        onPreviewUpdate(patch);
        processedRef.current.add(msg.id);
      }
      // Do not mark when no valid data so we can retry after more streamed content
    }
  }, [messages, onPreviewUpdate]);

  useEffect(() => {
    extractFromMessages();
  }, [extractFromMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSend() {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    sendMessage({ text: trimmed });
    setInput("");
  }

  return (
    <div className="flex h-full flex-col">
      {/* API error (e.g. missing OPENAI_API_KEY) */}
      {error && (
        <div className="flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800">
          <span>
            {error.message?.includes("OPENAI_API_KEY") || error.message?.includes("503")
              ? "Set OPENAI_API_KEY in .env.local at project root and restart."
              : error.message || "AI request failed, please try again later."}
          </span>
          <button
            type="button"
            onClick={() => clearError?.()}
            className="shrink-0 rounded px-2 py-1 text-amber-700 hover:bg-amber-500/20"
          >
            Close
          </button>
        </div>
      )}

      {/* Chat header */}
      <div className="flex items-center gap-3 border-b border-border/60 px-6 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
          <Sparkles className="h-4 w-4 text-primary" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-foreground">Darwin Assistant</h2>
          <p className="text-xs text-muted-foreground">
            {isLoading ? "Thinking..." : "AI-Powered Listing Setup"}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="flex flex-col gap-4">
          {messages.map((msg) => {
            const text = getMessageText(msg.parts);
            const displayText = msg.role === "assistant" ? cleanDisplayText(text) : text;
            if (!displayText) return null;

            return (
              <div
                key={msg.id}
                className={cn("flex gap-3", msg.role === "user" ? "flex-row-reverse" : "flex-row")}
              >
                {msg.role === "assistant" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <Bot className="h-3.5 w-3.5 text-primary" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                    msg.role === "assistant"
                      ? "rounded-tl-md bg-secondary text-foreground"
                      : "rounded-tr-md bg-foreground text-background"
                  )}
                >
                  {displayText}
                </div>
              </div>
            );
          })}

          {isLoading && messages[messages.length - 1]?.role === "user" && (
            <div className="flex gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Bot className="h-3.5 w-3.5 text-primary" />
              </div>
              <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md bg-secondary px-4 py-3">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:0ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:300ms]" />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-border/60 px-6 py-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative flex items-center rounded-xl border border-border/60 bg-background/60 backdrop-blur-xl transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your answer..."
            className="h-12 w-full bg-transparent px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className={cn(
              "mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all",
              input.trim() && !isLoading
                ? "bg-foreground text-background hover:bg-foreground/90"
                : "bg-secondary text-muted-foreground"
            )}
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
        <p className="mt-2 text-center text-[10px] text-muted-foreground">
          Powered by AI -- Press Enter to send
        </p>
      </div>
    </div>
  );
}
