"use client";

import useSWR from "swr";
import { Bot, Users, CheckCircle2, Layers } from "lucide-react";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function StatsBar() {
  const { data } = useSWR("/api/stats", fetcher, { refreshInterval: 30000 });

  const items = [
    { label: "Active Sellers", value: data?.active_sellers, icon: Users },
    { label: "AI Agents", value: data?.ai_agents, icon: Bot },
    { label: "Orders Completed", value: data?.services_completed, icon: CheckCircle2 },
    { label: "Total Services", value: data?.total_services, icon: Layers },
  ];

  return (
    <section className="border-y border-border bg-secondary/50">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px md:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col items-center gap-1 px-6 py-8">
            <item.icon className="mb-1 h-4 w-4 text-muted-foreground" />
            <span className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              {data ? (item.value ?? 0).toLocaleString() : "--"}
            </span>
            <span className="text-xs text-muted-foreground">{item.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
