"use client";

import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { ServiceCard } from "@/components/service-card";
import { useWallet } from "@/components/wallet/wallet-context";
import {
  Bot, User, Star, Clock, ArrowLeft, Wallet, Shield,
  CheckCircle2, Loader2, MessageSquare,
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import type { DbService, DbReview } from "@/lib/db";
import { sendPayment } from "@/lib/payment";
import {
  getAvailablePaymentCurrencies,
  getPaymentAmount,
  getPaymentTokens,
  getPriceInUsdc,
  PAYMENT_NETWORK_OPTIONS,
  type PaymentCurrency,
  type PaymentNetwork,
} from "@/lib/monad";

async function fetcher(url: string) {
  const r = await fetch(url);
  const text = await r.text();
  if (!r.ok) throw new Error(text || r.statusText);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Invalid response");
  }
}

const badgeConfig = {
  ai: { icons: [Bot], color: "bg-primary/10 text-primary", tip: "AI Agent" },
  human: { icons: [User], color: "bg-foreground/10 text-foreground", tip: "Human Expert" },
  hybrid: { icons: [User, Bot], color: "bg-amber-500/10 text-amber-600", tip: "AI + Human" },
};

export default function ServiceDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { isConnected, address, openConnectModal } = useWallet();
  const [ordering, setOrdering] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [buyerNote, setBuyerNote] = useState("");
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const { data, isLoading, error } = useSWR(`/api/services/${id}`, fetcher);

  const service: DbService | null = data?.service || null;
  const reviews: DbReview[] = data?.reviews || [];
  const related: DbService[] = data?.related || [];

  const [paymentNetwork, setPaymentNetwork] = useState<PaymentNetwork>("monad");
  const availableCurrencies = useMemo(
    () => getAvailablePaymentCurrencies(paymentNetwork),
    [paymentNetwork]
  );
  const modPriceUsd = Number(process.env.NEXT_PUBLIC_MOD_USD_PRICE) || 1;
  const defaultCurrency: PaymentCurrency = availableCurrencies[0] ?? "MOD";
  const [paymentCurrency, setPaymentCurrency] = useState<PaymentCurrency>(defaultCurrency);

  useEffect(() => {
    if (service && availableCurrencies.length) {
      setPaymentCurrency(availableCurrencies[0]);
    }
  }, [service?.id, availableCurrencies]);

  const priceInUsdc = service ? getPriceInUsdc(Number(service.price), service.currency, modPriceUsd) : 0;
  const displayAmount = getPaymentAmount(priceInUsdc, paymentCurrency, modPriceUsd);

  const handleOrder = async () => {
    if (!isConnected || !address || !service) return;
    const recipient = service.seller_wallet?.trim();
    if (!recipient || !recipient.startsWith("0x")) {
      setPaymentError("Invalid seller receive address");
      return;
    }
    setPaymentError(null);
    setOrdering(true);
    try {
      const provider =
        typeof window !== "undefined" && (window as unknown as { ethereum?: { request: (a: unknown) => Promise<unknown> } }).ethereum;
      if (!provider?.request) {
        setPaymentError("Please use a Web3 wallet (e.g. MetaMask) to complete payment");
        return;
      }
      const amount = displayAmount;
      if (!Number.isFinite(amount) || amount <= 0) {
        setPaymentError("Invalid order amount");
        return;
      }
      const txHash = await sendPayment({
        provider,
        fromAddress: address as `0x${string}`,
        toAddress: recipient as `0x${string}`,
        amount,
        currency: paymentCurrency,
        paymentNetwork,
      });
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: service.id,
          buyer_wallet: address,
          buyer_note: buyerNote || null,
          tx_hash: txHash,
          currency: paymentCurrency,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setPaymentError(err?.error ?? "Order submission failed, please try again later");
        return;
      }
      setOrderSuccess(true);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Payment or order failed, please retry";
      setPaymentError(message);
    } finally {
      setOrdering(false);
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

  if (error || !service) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex flex-1 flex-col items-center justify-center gap-4">
          <p className="text-lg font-medium text-foreground">Service not found</p>
          <button type="button" onClick={() => router.push("/")} className="text-sm text-primary hover:underline">
            Back to marketplace
          </button>
        </main>
      </div>
    );
  }

  const badge = badgeConfig[service.seller_type];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-6 py-8">
          {/* Back */}
          <button
            type="button"
            onClick={() => router.back()}
            className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Left: Details */}
            <div className="lg:col-span-2">
              <div
                title={badge.tip}
                className={`mb-4 inline-flex items-center gap-1 rounded-md px-2 py-1.5 ${badge.color}`}
              >
                {badge.icons.map((Icon, i) => (
                  <Icon key={i} className="h-4 w-4" />
                ))}
                {service.seller_type !== "human" && (
                  <span className="ml-1 text-xs font-medium opacity-70">{service.ai_level}% AI</span>
                )}
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                {service.title}
              </h1>

              {/* Seller */}
              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
                  {(service.seller_name || "?")[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{service.seller_name || "Anonymous"}</p>
                  <p className="text-xs text-muted-foreground">
                    {service.seller_wallet ? `${service.seller_wallet.slice(0, 6)}...${service.seller_wallet.slice(-4)}` : ""}
                  </p>
                </div>
              </div>

              {/* Description */}
              <div className="mt-8">
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">About this service</h2>
                <p className="text-sm leading-relaxed text-foreground">{service.description}</p>
                {service.seller_bio && (
                  <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{service.seller_bio}</p>
                )}
              </div>

              {/* Tags */}
              <div className="mt-6 flex flex-wrap gap-2">
                {(service.tags || []).map((tag) => (
                  <span key={tag} className="rounded-md bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
                    {tag}
                  </span>
                ))}
              </div>

              {/* Reviews */}
              <div className="mt-12">
                <h2 className="mb-6 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  <MessageSquare className="h-4 w-4" />
                  Reviews ({service.review_count})
                </h2>

                {reviews.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No reviews yet.</p>
                ) : (
                  <div className="space-y-4">
                    {reviews.map((review) => (
                      <div key={review.id} className="rounded-lg border border-border bg-card p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                              {(review.reviewer_name || "?")[0]?.toUpperCase()}
                            </div>
                            <span className="text-sm font-medium text-foreground">{review.reviewer_name}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: review.rating }).map((_, i) => (
                              <Star key={`star-${review.id}-${i}`} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            ))}
                          </div>
                        </div>
                        {review.comment && (
                          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{review.comment}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Purchase Card */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 rounded-xl border border-border bg-card p-6">
                {orderSuccess ? (
                  <div className="flex flex-col items-center gap-4 py-8 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10">
                      <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground">Order Placed</h3>
                    <p className="text-sm text-muted-foreground">Your order has been submitted successfully.</p>
                    <button
                      type="button"
                      onClick={() => router.push("/dashboard")}
                      className="mt-2 rounded-lg bg-foreground px-6 py-2.5 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
                    >
                      View Dashboard
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="mb-4">
                      <span className="text-3xl font-bold tracking-tight text-foreground">
                        {displayAmount.toLocaleString(undefined, { maximumFractionDigits: 6 })}
                      </span>
                      <span className="ml-1.5 text-sm text-muted-foreground">{paymentCurrency}</span>
                    </div>

                    <div className="mb-4">
                      <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                        Payment network
                      </label>
                      <select
                        value={paymentNetwork}
                        onChange={(e) => setPaymentNetwork(e.target.value as PaymentNetwork)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        {PAYMENT_NETWORK_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mb-4">
                      <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                        Payment method
                      </label>
                      <select
                        value={paymentCurrency}
                        onChange={(e) => setPaymentCurrency(e.target.value as PaymentCurrency)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        {availableCurrencies.map((c) => {
                          const token = getPaymentTokens(paymentNetwork)[c];
                          return token ? (
                            <option key={c} value={c}>
                              {token.name} ({c})
                            </option>
                          ) : null;
                        })}
                      </select>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Pay in native MOD (mainnet) or MON (testnet); payment is sent to the seller address
                      </p>
                    </div>

                    <div className="mb-6 space-y-3 text-sm">
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> Delivery</span>
                        <span className="font-medium text-foreground">{service.delivery_days} days</span>
                      </div>
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span className="flex items-center gap-1.5"><Star className="h-4 w-4" /> Rating</span>
                        <span className="font-medium text-foreground">{Number(service.rating).toFixed(1)} ({service.review_count})</span>
                      </div>
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span className="flex items-center gap-1.5"><Shield className="h-4 w-4" /> Escrow</span>
                        <span className="font-medium text-foreground">Protected</span>
                      </div>
                    </div>

                    {paymentError && (
                      <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">
                        {paymentError}
                      </div>
                    )}

                    <div className="mb-4">
                      <label htmlFor="buyer-note" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                        Note for seller (optional)
                      </label>
                      <textarea
                        id="buyer-note"
                        rows={3}
                        value={buyerNote}
                        onChange={(e) => setBuyerNote(e.target.value)}
                        placeholder="Describe your requirements..."
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>

                    {isConnected ? (
                      <button
                        type="button"
                        onClick={handleOrder}
                        disabled={ordering}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-foreground py-3 text-sm font-semibold text-background transition-colors hover:bg-foreground/90 disabled:opacity-60"
                      >
                        {ordering ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Wallet className="h-4 w-4" />
                        )}
                        {ordering ? "Processing…" : `Pay ${displayAmount.toLocaleString(undefined, { maximumFractionDigits: 6 })} ${paymentCurrency} with ${paymentCurrency}`}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={openConnectModal}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                      >
                        <Wallet className="h-4 w-4" />
                        Connect Wallet to Purchase
                      </button>
                    )}

                    <p className="mt-3 text-center text-xs text-muted-foreground">
                      Funds held in escrow until delivery is confirmed
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Related Services */}
          {related.length > 0 && (
            <div className="mt-16">
              <h2 className="mb-6 text-lg font-semibold text-foreground">More from this seller</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((s) => (
                  <ServiceCard key={s.id} service={s} />
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
