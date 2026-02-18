"use client";

import { Bot, User, Zap, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

const filters = [
  { key: "all", label: "All Services", icon: Layers },
  { key: "ai", label: "Pure AI", icon: Bot },
  { key: "human", label: "Human Expert", icon: User },
  { key: "hybrid", label: "AI + Human", icon: Zap },
] as const;

export function FilterBar({
  activeFilter,
  onFilterChange,
}: {
  activeFilter: string;
  onFilterChange: (f: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-card p-1">
      {filters.map((f) => (
        <button
          key={f.key}
          type="button"
          onClick={() => onFilterChange(f.key)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-all",
            activeFilter === f.key
              ? "bg-foreground text-background shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <f.icon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{f.label}</span>
        </button>
      ))}
    </div>
  );
}
