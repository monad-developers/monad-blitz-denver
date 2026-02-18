"use client";

import React from "react"

import { useRouter } from "next/navigation";
import useSWR from "swr";
import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { useWallet } from "@/components/wallet/wallet-context";
import {
  Wallet, Package, ShoppingBag, Layers, DollarSign,
  Loader2, Bot, User, Zap, Clock, Star, Plus,
  CheckCircle2, AlertTriangle, XCircle, Truck,
} from "lucide-react";
import { useState } from "react";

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

const statusConfig: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  pending: { label: "Pending", icon: Clock, color: "text-muted-foreground" },
  paid: { label: "Paid", icon: CheckCircle2, color: "text-primary" },
  in_progress: { label: "In Progress", icon: Package, color: "text-amber-600" },
  delivered: { label: "Delivered", icon: Truck, color: "text-emerald-600" },
  completed: { label: "Completed", icon: CheckCircle2, color: "text-emerald-600" },
  disputed: { label: "Disputed", icon: AlertTriangle, color: "text-red-600" },
  cancelled: { label: "Cancelled", icon: XCircle, color: "text-muted-foreground" },
  refunded: { label: "Refunded", icon: XCircle, color: "text-muted-foreground" },
};

const sellerTypeBadge = {
  ai: { icon: Bot, label: "AI", color: "text-primary" },
  human: { icon: User, label: "Human", color: "text-foreground" },
  hybrid: { icon: Zap, label: "Hybrid", color: "text-amber-600" },
};

type TabType = "purchases" | "sales" | "services";

export default function DashboardPage() {
  const { isConnected, address, openConnectModal } = useWallet();
  const [activeTab, setActiveTab] = useState<TabType>("purchases");
  const router = useRouter();

  const { data: profileData, isLoading: profileLoading } = useSWR(
    isConnected && address ? `/api/users/${address.toLowerCase()}` : null,
    fetcher
  );
  const { data: purchasesData } = useSWR(
    isConnected && address ? `/api/orders?wallet=${address.toLowerCase()}&role=buyer` : null,
    fetcher
  );
  const { data: salesData } = useSWR(
    isConnected && address ? `/api/orders?wallet=${address.toLowerCase()}&role=seller` : null,
    fetcher
  );

  const profile = profileData?.user;
  const userServices = profileData?.services || [];
  const userStats = profileData?.stats;
  const purchases = purchasesData?.orders || [];
  const sales = salesData?.orders || [];

  if (!isConnected) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
          <Wallet className="h-12 w-12 text-muted-foreground" />
          <div className="text-center">
            <h1 className="text-xl font-semibold text-foreground">Connect Your Wallet</h1>
            <p className="mt-2 text-sm text-muted-foreground">Connect a wallet to view your dashboard.</p>
          </div>
          <button
            type="button"
            onClick={openConnectModal}
            className="rounded-lg bg-foreground px-6 py-2.5 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
          >
            Connect Wallet
          </button>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (profileLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex flex-1 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </main>
      </div>
    );
  }

  const tabs: { key: TabType; label: string; icon: React.ElementType; count: number }[] = [
    { key: "purchases", label: "My Purchases", icon: ShoppingBag, count: purchases.length },
    { key: "sales", label: "My Sales", icon: DollarSign, count: sales.length },
    { key: "services", label: "My Services", icon: Layers, count: userServices.length },
  ];

  const currentOrders = activeTab === "purchases" ? purchases : activeTab === "sales" ? sales : [];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-6 py-8">
          {/* Profile Header */}
          <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-lg font-bold text-secondary-foreground">
                {(profile?.display_name || "?")[0]?.toUpperCase()}
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">{profile?.display_name || "Anonymous"}</h1>
                <p className="font-mono text-xs text-muted-foreground">
                  {address ? `${address.slice(0, 6)}...${address.slice(-4)}` : ""}
                </p>
              </div>
            </div>
            <Link
              href="/list"
              className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
            >
              <Plus className="h-4 w-4" />
              List a Service
            </Link>
          </div>

          {/* Stats */}
          <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              { label: "Active Services", value: userStats?.active_services ?? 0, icon: Layers },
              { label: "Completed Orders", value: userStats?.completed_orders ?? 0, icon: CheckCircle2 },
              { label: "Total Earned", value: `${(userStats?.total_earned ?? 0).toLocaleString()} MOD`, icon: DollarSign },
              { label: "Purchases", value: purchases.length, icon: ShoppingBag },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-border bg-card p-4">
                <stat.icon className="mb-2 h-4 w-4 text-muted-foreground" />
                <p className="text-xl font-bold text-foreground">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="mb-6 flex items-center gap-1 rounded-lg border border-border bg-card p-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium transition-all ${
                  activeTab === tab.key
                    ? "bg-foreground text-background shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <tab.icon className="h-3.5 w-3.5" />
                {tab.label}
                <span className={`ml-1 rounded-full px-1.5 py-0.5 text-xs ${
                  activeTab === tab.key ? "bg-background/20 text-background" : "bg-muted text-muted-foreground"
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Services Tab */}
          {activeTab === "services" ? (
            userServices.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card py-16 text-center">
                <Layers className="mb-4 h-8 w-8 text-muted-foreground" />
                <p className="text-lg font-medium text-foreground">No services listed yet</p>
                <p className="mt-1 text-sm text-muted-foreground">Create your first listing to start earning.</p>
                <Link
                  href="/list"
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background"
                >
                  <Plus className="h-4 w-4" /> Create Listing
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {userServices.map((svc: { id: number; title: string; seller_type: string; price: number; currency: string; rating: number; review_count: number; status: string }) => {
                  const badge = sellerTypeBadge[svc.seller_type as keyof typeof sellerTypeBadge] || sellerTypeBadge.hybrid;
                  const BadgeIcon = badge.icon;
                  return (
                    <Link
                      key={svc.id}
                      href={`/service/${svc.id}`}
                      className="flex items-center justify-between rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground/15"
                    >
                      <div className="flex items-center gap-3">
                        <BadgeIcon className={`h-4 w-4 ${badge.color}`} />
                        <div>
                          <p className="text-sm font-medium text-foreground">{svc.title}</p>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              {Number(svc.rating).toFixed(1)}
                            </span>
                            <span>({svc.review_count} reviews)</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-foreground">{Number(svc.price).toLocaleString()} {svc.currency}</p>
                        <p className={`text-xs ${svc.status === "active" ? "text-emerald-600" : "text-muted-foreground"}`}>
                          {svc.status}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )
          ) : (
            /* Orders Tab (purchases/sales) */
            currentOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card py-16 text-center">
                <Package className="mb-4 h-8 w-8 text-muted-foreground" />
                <p className="text-lg font-medium text-foreground">
                  No {activeTab === "purchases" ? "purchases" : "sales"} yet
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {activeTab === "purchases"
                    ? "Browse services to make your first purchase."
                    : "Once someone buys your service, it will appear here."}
                </p>
                {activeTab === "purchases" && (
                  <Link
                    href="/"
                    className="mt-4 rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background"
                  >
                    Browse Services
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {currentOrders.map((order: { id: number; service_title: string; service_seller_type: string; amount: number; currency: string; status: string; created_at: string; seller_name: string; buyer_name: string }) => {
                  const st = statusConfig[order.status] || statusConfig.pending;
                  const StIcon = st.icon;
                  return (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => router.push(`/order/${order.id}`)}
                      className="flex w-full items-center justify-between rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-foreground/15"
                    >
                      <div>
                        <p className="text-sm font-medium text-foreground">{order.service_title}</p>
                        <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                          <span>{activeTab === "purchases" ? `Seller: ${order.seller_name}` : `Buyer: ${order.buyer_name}`}</span>
                          <span>{new Date(order.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-semibold text-foreground">
                          {Number(order.amount).toLocaleString()} {order.currency}
                        </span>
                        <span className={`inline-flex items-center gap-1 text-xs font-medium ${st.color}`}>
                          <StIcon className="h-3.5 w-3.5" />
                          {st.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
