"use client";

import React from "react"

import { useParams, useRouter } from "next/navigation";
import useSWR, { mutate } from "swr";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { useWallet } from "@/components/wallet/wallet-context";
import {
  ArrowLeft, Loader2, CheckCircle2, Clock, Package,
  AlertTriangle, Send, XCircle, Truck,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const statusConfig: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  pending: { label: "Pending", icon: Clock, color: "text-muted-foreground bg-muted" },
  paid: { label: "Paid", icon: CheckCircle2, color: "text-primary bg-primary/10" },
  in_progress: { label: "In Progress", icon: Package, color: "text-amber-600 bg-amber-500/10" },
  delivered: { label: "Delivered", icon: Truck, color: "text-emerald-600 bg-emerald-500/10" },
  completed: { label: "Completed", icon: CheckCircle2, color: "text-emerald-600 bg-emerald-500/10" },
  disputed: { label: "Disputed", icon: AlertTriangle, color: "text-red-600 bg-red-500/10" },
  cancelled: { label: "Cancelled", icon: XCircle, color: "text-muted-foreground bg-muted" },
  refunded: { label: "Refunded", icon: XCircle, color: "text-muted-foreground bg-muted" },
};

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { address } = useWallet();
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [updating, setUpdating] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const apiUrl = `/api/orders/${id}`;
  const { data, isLoading } = useSWR(apiUrl, fetcher, { refreshInterval: 5000 });

  const order = data?.order;
  const messages = data?.messages || [];

  const isBuyer = address && order?.buyer_wallet?.toLowerCase() === address.toLowerCase();
  const isSeller = address && order?.seller_wallet?.toLowerCase() === address.toLowerCase();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const sendMessage = async () => {
    if (!message.trim() || !address) return;
    setSending(true);
    try {
      await fetch(`/api/orders/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wallet_address: address, content: message.trim() }),
      });
      setMessage("");
      mutate(apiUrl);
    } catch { /* silently fail */ } finally {
      setSending(false);
    }
  };

  const updateStatus = async (newStatus: string) => {
    if (!address) return;
    setUpdating(true);
    try {
      await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, wallet_address: address }),
      });
      mutate(apiUrl);
    } catch { /* silently fail */ } finally {
      setUpdating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex flex-1 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </main>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex flex-1 flex-col items-center justify-center gap-4">
          <p className="text-lg font-medium text-foreground">Order not found</p>
          <button type="button" onClick={() => router.push("/dashboard")} className="text-sm text-primary hover:underline">
            Go to Dashboard
          </button>
        </main>
      </div>
    );
  }

  const status = statusConfig[order.status] || statusConfig.pending;
  const StatusIcon = status.icon;

  // Determine available actions
  const sellerActions: { label: string; status: string; variant: string }[] = [];
  const buyerActions: { label: string; status: string; variant: string }[] = [];

  if (order.status === "paid" && isSeller) {
    sellerActions.push({ label: "Start Working", status: "in_progress", variant: "primary" });
  }
  if (order.status === "in_progress" && isSeller) {
    sellerActions.push({ label: "Mark as Delivered", status: "delivered", variant: "primary" });
  }
  if (order.status === "delivered" && isBuyer) {
    buyerActions.push({ label: "Confirm & Complete", status: "completed", variant: "primary" });
    buyerActions.push({ label: "Open Dispute", status: "disputed", variant: "danger" });
  }

  const actions = isSeller ? sellerActions : buyerActions;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-5xl px-6 py-8">
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </button>

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Left: Order Info */}
            <div className="lg:col-span-1">
              <div className="rounded-xl border border-border bg-card p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    Order #{order.id}
                  </h2>
                  <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${status.color}`}>
                    <StatusIcon className="h-3.5 w-3.5" />
                    {status.label}
                  </span>
                </div>

                <h3 className="text-base font-semibold text-foreground">{order.service_title}</h3>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Amount</span>
                    <span className="font-semibold text-foreground">{Number(order.amount).toLocaleString()} {order.currency}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Buyer</span>
                    <span className="font-medium text-foreground">{order.buyer_name || "Anonymous"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Seller</span>
                    <span className="font-medium text-foreground">{order.seller_name || "Anonymous"}</span>
                  </div>
                  {order.delivery_deadline && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Deadline</span>
                      <span className="font-medium text-foreground">
                        {new Date(order.delivery_deadline).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  {order.tx_hash && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Tx</span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {order.tx_hash.slice(0, 8)}...{order.tx_hash.slice(-6)}
                      </span>
                    </div>
                  )}
                </div>

                {order.buyer_note && (
                  <div className="mt-4 rounded-lg bg-secondary p-3">
                    <p className="text-xs font-medium text-muted-foreground">Buyer Note</p>
                    <p className="mt-1 text-sm text-foreground">{order.buyer_note}</p>
                  </div>
                )}

                {/* Actions */}
                {actions.length > 0 && (
                  <div className="mt-6 space-y-2">
                    {actions.map((action) => (
                      <button
                        key={action.status}
                        type="button"
                        onClick={() => updateStatus(action.status)}
                        disabled={updating}
                        className={`flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-colors disabled:opacity-60 ${
                          action.variant === "danger"
                            ? "border border-red-200 bg-red-500/10 text-red-600 hover:bg-red-500/20"
                            : "bg-foreground text-background hover:bg-foreground/90"
                        }`}
                      >
                        {updating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {action.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Status Timeline */}
                <div className="mt-6 border-t border-border pt-4">
                  <p className="mb-3 text-xs font-medium text-muted-foreground">Timeline</p>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
                      Created {new Date(order.created_at).toLocaleString()}
                    </div>
                    {order.delivered_at && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Delivered {new Date(order.delivered_at).toLocaleString()}
                      </div>
                    )}
                    {order.completed_at && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Completed {new Date(order.completed_at).toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Messages */}
            <div className="lg:col-span-2">
              <div className="flex h-full flex-col rounded-xl border border-border bg-card">
                <div className="border-b border-border px-6 py-4">
                  <h2 className="text-sm font-semibold text-foreground">Messages</h2>
                </div>

                <div className="flex-1 overflow-y-auto p-6" style={{ minHeight: "400px", maxHeight: "600px" }}>
                  {messages.length === 0 ? (
                    <p className="text-center text-sm text-muted-foreground">No messages yet. Start the conversation.</p>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((msg: { id: number; sender_id: number; sender_name: string; content: string; created_at: string }) => {
                        const isMe = address && (
                          (isBuyer && msg.sender_id === order.buyer_id) ||
                          (isSeller && msg.sender_id === order.seller_id)
                        );
                        return (
                          <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                            <div className={`max-w-[75%] rounded-lg px-4 py-2.5 ${
                              isMe
                                ? "bg-foreground text-background"
                                : "bg-secondary text-foreground"
                            }`}>
                              <p className={`mb-1 text-xs font-medium ${isMe ? "text-background/60" : "text-muted-foreground"}`}>
                                {msg.sender_name || "Unknown"}
                              </p>
                              <p className="text-sm">{msg.content}</p>
                              <p className={`mt-1 text-xs ${isMe ? "text-background/40" : "text-muted-foreground/60"}`}>
                                {new Date(msg.created_at).toLocaleTimeString()}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </div>

                {/* Input */}
                {(isBuyer || isSeller) && !["completed", "cancelled", "refunded"].includes(order.status) && (
                  <div className="border-t border-border p-4">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendMessage();
                      }}
                      className="flex items-center gap-3"
                    >
                      <input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Type a message..."
                        className="flex-1 rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <button
                        type="submit"
                        disabled={sending || !message.trim()}
                        className="flex h-10 w-10 items-center justify-center rounded-lg bg-foreground text-background transition-colors hover:bg-foreground/90 disabled:opacity-40"
                      >
                        {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
