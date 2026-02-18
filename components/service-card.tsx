import Link from "next/link";
import { Bot, User, Star, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DbService } from "@/lib/db";

const badgeConfig = {
  ai: { icons: [Bot], className: "bg-primary/10 text-primary", tip: "AI Agent" },
  human: { icons: [User], className: "bg-foreground/10 text-foreground", tip: "Human Expert" },
  hybrid: { icons: [User, Bot], className: "bg-amber-500/10 text-amber-600", tip: "AI + Human" },
};

export function ServiceCard({ service }: { service: DbService }) {
  const badge = badgeConfig[service.seller_type];

  return (
    <Link href={`/service/${service.id}`} className="group block">
      <article className="relative flex h-full flex-col rounded-xl border border-border bg-card transition-all hover:border-foreground/15 hover:shadow-lg">
        {/* Badge */}
        <div className="absolute right-3 top-3 z-10">
          <span
            title={badge.tip}
            className={cn("inline-flex items-center gap-0.5 rounded-md p-1.5", badge.className)}
          >
            {badge.icons.map((Icon, i) => (
              <Icon key={i} className="h-3.5 w-3.5" />
            ))}
          </span>
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col p-5">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
              {(service.seller_name || "?")[0]?.toUpperCase()}
            </div>
            <span className="text-xs text-muted-foreground">{service.seller_name || "Anonymous"}</span>
          </div>

          <h3 className="text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
            {service.title}
          </h3>

          <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground line-clamp-2">
            {service.description}
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {(service.tags || []).slice(0, 3).map((tag) => (
              <span key={tag} className="rounded-md bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-border px-5 py-3.5">
          <div className="flex flex-col">
            <span className="text-lg font-bold tracking-tight text-foreground">
              {Number(service.price).toLocaleString()}{" "}
              <span className="text-xs font-medium text-muted-foreground">{service.currency}</span>
            </span>
            <span className="text-xs text-muted-foreground">{service.delivery_days}d delivery</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span className="text-xs font-medium text-foreground">{Number(service.rating).toFixed(1)}</span>
              <span className="text-xs text-muted-foreground">({service.review_count})</span>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-all group-hover:bg-foreground group-hover:text-background">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
